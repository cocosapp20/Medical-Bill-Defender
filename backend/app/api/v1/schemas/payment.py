"""Payment-related Pydantic schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID
from decimal import Decimal

from pydantic import BaseModel, Field


# =============================================================================
# PAYMENT METHOD SCHEMAS
# =============================================================================


class SetupIntentResponse(BaseModel):
    """Response from creating a Stripe Setup Intent."""
    client_secret: str
    setup_intent_id: str
    customer_id: str


class SavePaymentMethodRequest(BaseModel):
    """Request to save a payment method after successful setup."""
    payment_method_id: str = Field(..., description="Stripe payment method ID (pm_xxx)")


class PaymentMethodResponse(BaseModel):
    """Response containing payment method details."""
    id: UUID
    card_last_four: Optional[str] = None
    card_brand: Optional[str] = None
    card_exp_month: Optional[int] = None
    card_exp_year: Optional[int] = None
    is_default: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class PaymentMethodListResponse(BaseModel):
    """List of payment methods."""
    payment_methods: list[PaymentMethodResponse]
    count: int


# =============================================================================
# TRANSACTION SCHEMAS
# =============================================================================


class PaymentTransactionResponse(BaseModel):
    """Response containing transaction details."""
    id: UUID
    transaction_type: str
    amount: Decimal
    currency: str
    description: Optional[str] = None
    status: str
    failure_reason: Optional[str] = None
    is_affirm_payment: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    """List of transactions."""
    transactions: list[PaymentTransactionResponse]
    count: int


# =============================================================================
# POA DOCUMENT SCHEMAS
# =============================================================================


class POADocumentRequest(BaseModel):
    """Request to create a POA document."""
    signature_data: str = Field(..., description="Base64 encoded PNG signature")
    patient_name: str
    patient_address: Optional[str] = None


class POADocumentResponse(BaseModel):
    """Response containing POA document details."""
    id: UUID
    bill_id: UUID
    document_version: str
    provider_name: Optional[str] = None
    provider_address: Optional[str] = None
    account_number: Optional[str] = None
    patient_name: Optional[str] = None
    signed_at: Optional[datetime] = None
    effective_date: Optional[datetime] = None
    expiration_date: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class POADocumentTextResponse(BaseModel):
    """Full POA document with legal text."""
    id: UUID
    document_text: str
    signature_data: Optional[str] = None
    signed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# =============================================================================
# CASE ACTIVATION SCHEMAS
# =============================================================================


class ActivateCaseRequest(BaseModel):
    """Request to activate a dispute case."""
    payment_method_id: UUID = Field(..., description="ID of saved payment method")
    poa_signature: str = Field(..., description="Base64 encoded PNG signature")
    patient_name: str
    patient_address: Optional[str] = None
    authorize_fee: bool = Field(..., description="User confirms authorization for success fee")


class CaseActivationResponse(BaseModel):
    """Response containing case activation details."""
    id: UUID
    bill_id: UUID
    status: str
    deposit_amount: Decimal
    deposit_status: str
    authorized_fee_percent: Decimal
    max_fee_amount: Decimal
    activated_at: datetime
    resolved_at: Optional[datetime] = None
    original_bill_amount: Optional[Decimal] = None
    final_bill_amount: Optional[Decimal] = None
    savings_amount: Optional[Decimal] = None
    success_fee_amount: Optional[Decimal] = None
    success_fee_status: Optional[str] = None
    used_affirm: bool

    class Config:
        from_attributes = True


class CaseActivationDetailResponse(CaseActivationResponse):
    """Detailed case activation with related data."""
    poa_document: Optional[POADocumentResponse] = None
    deposit_transaction: Optional[PaymentTransactionResponse] = None
    success_fee_transaction: Optional[PaymentTransactionResponse] = None


class RecordOutcomeRequest(BaseModel):
    """Request to record case outcome."""
    final_bill_amount: Decimal = Field(..., gt=0, description="Final bill amount after reduction")
    proof_description: Optional[str] = None


class SuccessFeeCalculation(BaseModel):
    """Success fee calculation breakdown."""
    original_bill_amount: Decimal
    final_bill_amount: Decimal
    savings_amount: Decimal
    fee_percent: Decimal
    calculated_fee: Decimal
    fee_cap: Decimal
    final_fee: Decimal
    deposit_credit: Decimal
    amount_due: Decimal
    offer_affirm: bool


# =============================================================================
# AFFIRM SCHEMAS
# =============================================================================


class AffirmCheckoutRequest(BaseModel):
    """Request to create an Affirm checkout."""
    case_activation_id: UUID


class AffirmCheckoutResponse(BaseModel):
    """Response from creating Affirm checkout."""
    checkout_url: str
    affirm_checkout_id: str
    monthly_payment_estimate: Optional[Decimal] = None


class AffirmStatusResponse(BaseModel):
    """Affirm payment status."""
    checkout_id: str
    status: str  # pending, confirmed, cancelled
    charge_id: Optional[str] = None


# =============================================================================
# FEE CONFIGURATION
# =============================================================================


class FeeConfigResponse(BaseModel):
    """Current fee configuration."""
    deposit_amount: Decimal
    success_fee_percent: Decimal
    max_success_fee: Decimal
    affirm_threshold: Decimal
