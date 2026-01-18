"""Bill upload and analysis schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field


# =============================================================================
# BILL UPLOAD SCHEMAS
# =============================================================================


class BillUploadResponse(BaseModel):
    """Response after uploading a bill."""

    id: UUID
    filename: str
    file_type: str
    file_size_bytes: int
    upload_status: str
    ocr_status: str
    analysis_status: str
    created_at: datetime

    class Config:
        from_attributes = True


class BillListItem(BaseModel):
    """Bill summary for list views."""

    id: UUID
    filename: str
    upload_status: str
    ocr_status: str
    analysis_status: str
    provider_name: Optional[str] = None
    service_date: Optional[date] = None
    total_billed: Optional[Decimal] = None
    patient_responsibility: Optional[Decimal] = None
    created_at: datetime

    class Config:
        from_attributes = True


class BillListResponse(BaseModel):
    """Paginated list of bills."""

    bills: list[BillListItem]
    total: int
    page: int
    page_size: int


# =============================================================================
# EXTRACTED CHARGE SCHEMAS
# =============================================================================


class ExtractedChargeBase(BaseModel):
    """Base charge fields."""

    line_number: Optional[int] = None
    description: Optional[str] = None
    service_date: Optional[date] = None
    procedure_code: Optional[str] = None
    code_type: Optional[str] = None
    revenue_code: Optional[str] = None
    quantity: int = 1
    unit_price: Optional[Decimal] = None
    total_price: Optional[Decimal] = None


class ExtractedChargeResponse(ExtractedChargeBase):
    """Charge with analysis results."""

    id: UUID
    bill_id: UUID

    # Analysis results
    matched_procedure_id: Optional[UUID] = None
    market_cash_median: Optional[Decimal] = None
    market_cash_p25: Optional[Decimal] = None
    market_cash_p75: Optional[Decimal] = None
    market_negotiated_median: Optional[Decimal] = None
    price_percentile: Optional[int] = None

    # Flags
    is_flagged: bool = False
    flag_reason: Optional[str] = None
    flag_severity: Optional[str] = None
    potential_savings: Optional[Decimal] = None

    # Confidence
    extraction_confidence: Optional[Decimal] = None

    class Config:
        from_attributes = True


# =============================================================================
# BILL ANALYSIS SCHEMAS
# =============================================================================


class BillAnalysisResponse(BaseModel):
    """Bill analysis results."""

    id: UUID
    bill_id: UUID

    # Summary metrics
    total_charges: Optional[Decimal] = None
    total_line_items: Optional[int] = None
    flagged_line_items: int = 0
    total_flagged_amount: Optional[Decimal] = None
    potential_savings_low: Optional[Decimal] = None
    potential_savings_high: Optional[Decimal] = None

    # Risk assessment
    overall_risk_score: Optional[Decimal] = None
    risk_tier: Optional[str] = None

    # Detailed findings
    findings: Optional[list[dict[str, Any]]] = None
    recommendations: Optional[list[dict[str, Any]]] = None

    # GFE comparison
    gfe_total: Optional[Decimal] = None
    gfe_variance: Optional[Decimal] = None
    gfe_variance_percent: Optional[Decimal] = None
    gfe_findings: Optional[list[dict[str, Any]]] = None

    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# =============================================================================
# FULL BILL DETAIL SCHEMA
# =============================================================================


class BillDetailResponse(BaseModel):
    """Full bill detail with charges and analysis."""

    id: UUID
    user_id: UUID
    filename: str
    file_type: str
    file_size_bytes: Optional[int] = None

    # Status
    upload_status: str
    ocr_status: str
    analysis_status: str

    # Extracted metadata
    provider_name: Optional[str] = None
    provider_address: Optional[str] = None
    service_date: Optional[date] = None
    statement_date: Optional[date] = None
    account_number: Optional[str] = None
    total_billed: Optional[Decimal] = None
    insurance_paid: Optional[Decimal] = None
    patient_responsibility: Optional[Decimal] = None

    # OCR confidence
    ocr_confidence: Optional[Decimal] = None

    # Related data
    charges: list[ExtractedChargeResponse] = []
    analysis: Optional[BillAnalysisResponse] = None

    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# =============================================================================
# DISPUTE LETTER SCHEMAS
# =============================================================================


class DisputeLetterCreate(BaseModel):
    """Request to generate a dispute letter."""

    letter_type: str = Field(..., pattern="^(overcharge|billing_error|insurance_appeal|gfe_dispute)$")


class DisputeLetterResponse(BaseModel):
    """Generated dispute letter."""

    id: UUID
    bill_id: UUID
    letter_type: str
    title: Optional[str] = None
    content: str
    created_at: datetime
    downloaded_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    response_received: bool = False
    outcome: Optional[str] = None

    class Config:
        from_attributes = True


class DisputeLetterUpdate(BaseModel):
    """Update dispute letter status."""

    sent_at: Optional[datetime] = None
    response_received: Optional[bool] = None
    response_date: Optional[date] = None
    response_notes: Optional[str] = None
    outcome: Optional[str] = Field(None, pattern="^(pending|resolved_full|resolved_partial|denied)$")


# =============================================================================
# APPEAL GUIDANCE SCHEMAS
# =============================================================================


class GuidanceStepResponse(BaseModel):
    """A single step in the appeal process."""

    step_number: int
    title: str
    description: str
    action_items: list[str] = []
    tips: list[str] = []
    timeline: Optional[str] = None


class DocumentChecklistResponse(BaseModel):
    """Checklist of documents needed for an appeal."""

    required: list[str] = []
    recommended: list[str] = []
    optional: list[str] = []


class EscalationPathResponse(BaseModel):
    """An escalation option if initial dispute fails."""

    name: str
    description: str
    when_to_use: str
    contact_info: Optional[str] = None
    website: Optional[str] = None


class AppealGuidanceResponse(BaseModel):
    """Complete guidance for appealing a medical bill."""

    bill_id: str
    risk_tier: str
    estimated_savings: Decimal
    recommended_approach: str
    steps: list[GuidanceStepResponse] = []
    document_checklist: DocumentChecklistResponse
    escalation_paths: list[EscalationPathResponse] = []
    key_talking_points: list[str] = []
    legal_rights: list[str] = []


class DisputeLetterGenerateRequest(BaseModel):
    """Request to generate a dispute letter with context."""

    letter_type: str = Field(..., pattern="^(overcharge|billing_error|insurance_appeal|gfe_dispute)$")
    patient_name: Optional[str] = None
    patient_address: Optional[str] = None
    # For billing_error type
    error_description: Optional[str] = None
    # For insurance_appeal type
    insurance_company: Optional[str] = None
    policy_number: Optional[str] = None
    claim_number: Optional[str] = None
    denial_reason: Optional[str] = None
    medical_necessity: Optional[str] = None
    # For gfe_dispute type
    gfe_amount: Optional[str] = None
    gfe_date: Optional[str] = None
