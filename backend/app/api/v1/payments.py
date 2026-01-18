"""Payment API endpoints for Stripe integration."""

from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.db.models import User, PaymentMethod, PaymentTransaction
from app.api.v1.auth import get_current_user
from app.services.stripe_service import StripeService
from app.config import get_settings
from app.api.v1.schemas.payment import (
    SetupIntentResponse,
    SavePaymentMethodRequest,
    PaymentMethodResponse,
    PaymentMethodListResponse,
    PaymentTransactionResponse,
    TransactionListResponse,
    FeeConfigResponse,
)

router = APIRouter(prefix="/payments", tags=["payments"])
settings = get_settings()


@router.post("/setup-intent", response_model=SetupIntentResponse)
async def create_setup_intent(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a Stripe Setup Intent for collecting card details.

    This is the first step in the card-on-file flow:
    1. Call this endpoint to get a client_secret
    2. Use the client_secret with Stripe Elements on the frontend
    3. After user enters card, call /payment-methods to save it
    """
    # Ensure user has a Stripe customer
    customer_id = await StripeService.create_customer(db, current_user)

    # Create setup intent
    setup_data = await StripeService.create_setup_intent(customer_id)

    return SetupIntentResponse(
        client_secret=setup_data["client_secret"],
        setup_intent_id=setup_data["setup_intent_id"],
        customer_id=customer_id
    )


@router.post("/payment-methods", response_model=PaymentMethodResponse)
async def save_payment_method(
    request: SavePaymentMethodRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Save a payment method after successful Stripe Setup Intent confirmation.

    Call this after the frontend successfully confirms the Setup Intent.
    The payment_method_id comes from Stripe's confirmation response.
    """
    if not current_user.stripe_customer_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User does not have a Stripe customer. Call /setup-intent first."
        )

    payment_method = await StripeService.save_payment_method(
        db=db,
        user=current_user,
        payment_method_id=request.payment_method_id,
        customer_id=current_user.stripe_customer_id
    )

    return PaymentMethodResponse.model_validate(payment_method)


@router.get("/payment-methods", response_model=PaymentMethodListResponse)
async def list_payment_methods(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all active payment methods for the current user.
    """
    payment_methods = await StripeService.get_payment_methods(db, current_user)

    return PaymentMethodListResponse(
        payment_methods=[PaymentMethodResponse.model_validate(pm) for pm in payment_methods],
        count=len(payment_methods)
    )


@router.get("/payment-methods/{method_id}", response_model=PaymentMethodResponse)
async def get_payment_method(
    method_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific payment method.
    """
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == method_id,
        PaymentMethod.user_id == current_user.id,
        PaymentMethod.is_active == True
    ).first()

    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment method not found"
        )

    return PaymentMethodResponse.model_validate(payment_method)


@router.delete("/payment-methods/{method_id}", response_model=PaymentMethodResponse)
async def delete_payment_method(
    method_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deactivate a payment method (soft delete).
    """
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == method_id,
        PaymentMethod.user_id == current_user.id,
        PaymentMethod.is_active == True
    ).first()

    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment method not found"
        )

    # Check if this is the only payment method with active cases
    # For now, just deactivate it
    updated_method = await StripeService.deactivate_payment_method(db, payment_method)

    return PaymentMethodResponse.model_validate(updated_method)


@router.post("/payment-methods/{method_id}/set-default", response_model=PaymentMethodResponse)
async def set_default_payment_method(
    method_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Set a payment method as the default.
    """
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == method_id,
        PaymentMethod.user_id == current_user.id,
        PaymentMethod.is_active == True
    ).first()

    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment method not found"
        )

    # Remove default from other methods
    db.query(PaymentMethod).filter(
        PaymentMethod.user_id == current_user.id,
        PaymentMethod.is_default == True
    ).update({"is_default": False})

    # Set this one as default
    payment_method.is_default = True
    db.commit()
    db.refresh(payment_method)

    return PaymentMethodResponse.model_validate(payment_method)


@router.get("/transactions", response_model=TransactionListResponse)
async def list_transactions(
    limit: int = 20,
    offset: int = 0,
    transaction_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List payment transactions for the current user.
    """
    query = db.query(PaymentTransaction).filter(
        PaymentTransaction.user_id == current_user.id
    )

    if transaction_type:
        query = query.filter(PaymentTransaction.transaction_type == transaction_type)

    total = query.count()
    transactions = query.order_by(PaymentTransaction.created_at.desc()).offset(offset).limit(limit).all()

    return TransactionListResponse(
        transactions=[PaymentTransactionResponse.model_validate(t) for t in transactions],
        count=total
    )


@router.get("/transactions/{transaction_id}", response_model=PaymentTransactionResponse)
async def get_transaction(
    transaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific transaction.
    """
    transaction = db.query(PaymentTransaction).filter(
        PaymentTransaction.id == transaction_id,
        PaymentTransaction.user_id == current_user.id
    ).first()

    if not transaction:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transaction not found"
        )

    return PaymentTransactionResponse.model_validate(transaction)


@router.get("/config", response_model=FeeConfigResponse)
async def get_fee_config():
    """
    Get the current fee configuration.
    This endpoint is public so users can see pricing before signing up.
    """
    return FeeConfigResponse(
        deposit_amount=settings.deposit_amount_cents / 100,
        success_fee_percent=settings.success_fee_percent,
        max_success_fee=settings.max_success_fee_cents / 100,
        affirm_threshold=settings.affirm_threshold_cents / 100
    )


@router.post("/webhook")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    """
    Handle Stripe webhooks.

    Stripe will call this endpoint for events like:
    - payment_intent.succeeded
    - payment_intent.payment_failed
    - charge.refunded
    """
    payload = await request.body()
    sig_header = request.headers.get("stripe-signature")

    if not sig_header:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Stripe signature"
        )

    try:
        event = StripeService.verify_webhook_signature(payload, sig_header)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Handle the event
    event_type = event.get("type")

    if event_type == "payment_intent.succeeded":
        # Payment succeeded - update transaction status
        payment_intent = event["data"]["object"]
        transaction = db.query(PaymentTransaction).filter(
            PaymentTransaction.stripe_payment_intent_id == payment_intent["id"]
        ).first()
        if transaction:
            transaction.status = "succeeded"
            transaction.stripe_charge_id = payment_intent.get("latest_charge")
            db.commit()

    elif event_type == "payment_intent.payment_failed":
        # Payment failed - update transaction status
        payment_intent = event["data"]["object"]
        transaction = db.query(PaymentTransaction).filter(
            PaymentTransaction.stripe_payment_intent_id == payment_intent["id"]
        ).first()
        if transaction:
            transaction.status = "failed"
            transaction.failure_reason = payment_intent.get("last_payment_error", {}).get("message")
            db.commit()

    elif event_type == "charge.refunded":
        # Charge refunded - handled by our refund endpoint
        pass

    return {"received": True}
