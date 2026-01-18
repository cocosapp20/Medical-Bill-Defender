"""Stripe payment processing service."""

import stripe
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import User, PaymentMethod, PaymentTransaction

settings = get_settings()

# Initialize Stripe with secret key
stripe.api_key = settings.stripe_secret_key


class StripeService:
    """Handle all Stripe API interactions for payment processing."""

    @staticmethod
    async def create_customer(db: Session, user: User) -> str:
        """
        Create a Stripe customer for the user.
        Returns the Stripe customer ID.
        """
        # Check if user already has a Stripe customer
        if user.stripe_customer_id:
            return user.stripe_customer_id

        # Create new Stripe customer
        customer = stripe.Customer.create(
            email=user.email,
            name=user.name,
            metadata={
                "user_id": str(user.id),
                "source": "medical_bill_defender"
            }
        )

        # Save customer ID to user record
        user.stripe_customer_id = customer.id
        db.commit()

        return customer.id

    @staticmethod
    async def create_setup_intent(customer_id: str) -> dict:
        """
        Create a Setup Intent for collecting card details without charging.
        Returns client_secret for frontend Stripe Elements.
        """
        setup_intent = stripe.SetupIntent.create(
            customer=customer_id,
            payment_method_types=["card"],
            usage="off_session",  # Allow charging later without customer present
            metadata={
                "purpose": "card_on_file"
            }
        )

        return {
            "client_secret": setup_intent.client_secret,
            "setup_intent_id": setup_intent.id
        }

    @staticmethod
    async def save_payment_method(
        db: Session,
        user: User,
        payment_method_id: str,
        customer_id: str
    ) -> PaymentMethod:
        """
        Save a confirmed payment method to our database.
        Call this after frontend confirms the SetupIntent.
        """
        # Retrieve payment method details from Stripe
        pm = stripe.PaymentMethod.retrieve(payment_method_id)

        # Attach payment method to customer (if not already attached)
        try:
            stripe.PaymentMethod.attach(payment_method_id, customer=customer_id)
        except stripe.error.InvalidRequestError:
            # Already attached, continue
            pass

        # Set as default payment method for the customer
        stripe.Customer.modify(
            customer_id,
            invoice_settings={"default_payment_method": payment_method_id}
        )

        # Deactivate any existing default payment methods for this user
        db.query(PaymentMethod).filter(
            PaymentMethod.user_id == user.id,
            PaymentMethod.is_default == True
        ).update({"is_default": False})

        # Create payment method record
        payment_method = PaymentMethod(
            user_id=user.id,
            stripe_payment_method_id=payment_method_id,
            stripe_customer_id=customer_id,
            card_last_four=pm.card.last4 if pm.card else None,
            card_brand=pm.card.brand if pm.card else None,
            card_exp_month=pm.card.exp_month if pm.card else None,
            card_exp_year=pm.card.exp_year if pm.card else None,
            is_default=True,
            is_active=True
        )

        db.add(payment_method)
        db.commit()
        db.refresh(payment_method)

        return payment_method

    @staticmethod
    async def charge_card(
        db: Session,
        user: User,
        payment_method: PaymentMethod,
        amount_cents: int,
        description: str,
        metadata: Optional[dict] = None
    ) -> PaymentTransaction:
        """
        Charge a saved card. Amount is in cents.
        Returns a PaymentTransaction record.
        """
        # Create payment intent and confirm immediately
        payment_intent = stripe.PaymentIntent.create(
            amount=amount_cents,
            currency="usd",
            customer=payment_method.stripe_customer_id,
            payment_method=payment_method.stripe_payment_method_id,
            off_session=True,  # Charging without customer present
            confirm=True,  # Confirm immediately
            description=description,
            metadata=metadata or {}
        )

        # Determine status based on Stripe response
        if payment_intent.status == "succeeded":
            status = "succeeded"
        elif payment_intent.status in ["requires_action", "requires_confirmation"]:
            status = "pending"
        else:
            status = "failed"

        # Get the charge ID if available
        charge_id = None
        if payment_intent.latest_charge:
            charge_id = payment_intent.latest_charge

        # Create transaction record
        transaction = PaymentTransaction(
            user_id=user.id,
            payment_method_id=payment_method.id,
            transaction_type="charge",
            amount=amount_cents / 100,  # Store as dollars
            currency="usd",
            description=description,
            stripe_payment_intent_id=payment_intent.id,
            stripe_charge_id=charge_id,
            status=status,
            metadata=metadata
        )

        db.add(transaction)
        db.commit()
        db.refresh(transaction)

        return transaction

    @staticmethod
    async def charge_deposit(
        db: Session,
        user: User,
        payment_method: PaymentMethod,
        case_id: UUID
    ) -> PaymentTransaction:
        """
        Charge the $49 refundable audit deposit.
        """
        deposit_amount = settings.deposit_amount_cents

        return await StripeService.charge_card(
            db=db,
            user=user,
            payment_method=payment_method,
            amount_cents=deposit_amount,
            description="Medical Bill Defender - Refundable Audit Deposit",
            metadata={
                "type": "deposit",
                "case_id": str(case_id)
            }
        )

    @staticmethod
    async def charge_success_fee(
        db: Session,
        user: User,
        payment_method: PaymentMethod,
        case_id: UUID,
        savings_amount: float,
        deposit_credited: bool = True
    ) -> PaymentTransaction:
        """
        Charge the success fee (25% of savings, capped at $2000).
        Credits the $49 deposit if deposit_credited is True.
        """
        # Calculate fee
        fee_amount = savings_amount * (settings.success_fee_percent / 100)
        fee_amount = min(fee_amount, settings.max_success_fee_cents / 100)

        # Credit deposit
        if deposit_credited:
            fee_amount = fee_amount - (settings.deposit_amount_cents / 100)
            fee_amount = max(0, fee_amount)  # Don't go negative

        fee_cents = int(fee_amount * 100)

        if fee_cents <= 0:
            # No charge needed, deposit covers the fee
            transaction = PaymentTransaction(
                user_id=user.id,
                payment_method_id=payment_method.id,
                transaction_type="success_fee",
                amount=0,
                currency="usd",
                description="Medical Bill Defender - Success Fee (covered by deposit)",
                status="succeeded",
                metadata={
                    "type": "success_fee",
                    "case_id": str(case_id),
                    "deposit_credited": True,
                    "original_fee": savings_amount * (settings.success_fee_percent / 100)
                }
            )
            db.add(transaction)
            db.commit()
            db.refresh(transaction)
            return transaction

        return await StripeService.charge_card(
            db=db,
            user=user,
            payment_method=payment_method,
            amount_cents=fee_cents,
            description=f"Medical Bill Defender - Success Fee (25% of ${savings_amount:.2f} savings)",
            metadata={
                "type": "success_fee",
                "case_id": str(case_id),
                "deposit_credited": deposit_credited,
                "savings_amount": savings_amount
            }
        )

    @staticmethod
    async def create_refund(
        db: Session,
        transaction: PaymentTransaction,
        amount_cents: Optional[int] = None,
        reason: str = "requested_by_customer"
    ) -> PaymentTransaction:
        """
        Refund a charge (full or partial).
        """
        if not transaction.stripe_charge_id:
            raise ValueError("Transaction has no Stripe charge ID to refund")

        # Full refund if no amount specified
        refund_amount = amount_cents if amount_cents else int(transaction.amount * 100)

        refund = stripe.Refund.create(
            charge=transaction.stripe_charge_id,
            amount=refund_amount,
            reason=reason
        )

        # Create refund transaction record
        refund_transaction = PaymentTransaction(
            user_id=transaction.user_id,
            payment_method_id=transaction.payment_method_id,
            transaction_type="refund",
            amount=refund_amount / 100,
            currency="usd",
            description=f"Refund for transaction {transaction.id}",
            stripe_charge_id=refund.id,
            status="succeeded" if refund.status == "succeeded" else "pending",
            metadata={
                "original_transaction_id": str(transaction.id),
                "refund_reason": reason
            }
        )

        db.add(refund_transaction)

        # Update original transaction status
        transaction.status = "refunded"
        db.commit()
        db.refresh(refund_transaction)

        return refund_transaction

    @staticmethod
    async def get_payment_methods(db: Session, user: User) -> list[PaymentMethod]:
        """
        Get all active payment methods for a user.
        """
        return db.query(PaymentMethod).filter(
            PaymentMethod.user_id == user.id,
            PaymentMethod.is_active == True
        ).order_by(PaymentMethod.is_default.desc(), PaymentMethod.created_at.desc()).all()

    @staticmethod
    async def deactivate_payment_method(
        db: Session,
        payment_method: PaymentMethod
    ) -> PaymentMethod:
        """
        Deactivate a payment method (soft delete).
        """
        # Detach from Stripe
        try:
            stripe.PaymentMethod.detach(payment_method.stripe_payment_method_id)
        except stripe.error.InvalidRequestError:
            pass  # Already detached or doesn't exist

        payment_method.is_active = False
        db.commit()
        db.refresh(payment_method)

        return payment_method

    @staticmethod
    def verify_webhook_signature(payload: bytes, sig_header: str) -> dict:
        """
        Verify Stripe webhook signature and return the event.
        """
        try:
            event = stripe.Webhook.construct_event(
                payload, sig_header, settings.stripe_webhook_secret
            )
            return event
        except ValueError:
            raise ValueError("Invalid payload")
        except stripe.error.SignatureVerificationError:
            raise ValueError("Invalid signature")
