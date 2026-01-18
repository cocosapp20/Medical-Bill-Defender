"""Hospital-related schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class HospitalLocation(BaseModel):
    """Hospital location."""

    address: str
    city: str
    state: str
    zip_code: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_primary: bool = False


class DataQualityInfo(BaseModel):
    """Hospital data quality information."""

    confidence_tier: str
    confidence_score: int
    last_updated: Optional[date] = None
    mrf_source: Optional[str] = None
    total_procedures: int = 0
    total_payers: int = 0
    completeness: dict = Field(default_factory=dict)


class CashPrices(BaseModel):
    """Cash price breakdown."""

    gross_charge: Optional[Decimal] = None
    discounted_cash: Optional[Decimal] = None
    minimum: Optional[Decimal] = None
    maximum: Optional[Decimal] = None


class PayerRate(BaseModel):
    """Individual payer negotiated rate."""

    payer: str
    plan: Optional[str] = None
    rate: Decimal
    rate_type: str = "negotiated"
    effective_date: Optional[date] = None


class RateRatioDetail(BaseModel):
    """Detailed rate ratio information."""

    ratio: Optional[float] = None
    premium_percent: Optional[float] = None
    baseline_type: Optional[str] = None
    baseline_value: Optional[Decimal] = None
    confidence: str = "low"


class RiskDriver(BaseModel):
    """Individual risk driver."""

    label: str
    description: str
    explanation: Optional[str] = None


class RiskAssessment(BaseModel):
    """Full risk assessment."""

    score: float
    tier: str
    tier_label: str
    drivers: list[RiskDriver] = Field(default_factory=list)
    questions_to_ask: list[str] = Field(default_factory=list)
    disclaimer: str = "This is an educational risk indicator, not a cost prediction. Always verify with your insurance and healthcare provider."


class ProcedureInfo(BaseModel):
    """Procedure information."""

    code: str
    code_type: str
    description: str
    family: Optional[str] = None


class ProcedurePricing(BaseModel):
    """Full procedure pricing breakdown for a hospital."""

    procedure: ProcedureInfo
    cash_prices: CashPrices
    negotiated_rates: list[PayerRate] = Field(default_factory=list)
    rate_ratio: RateRatioDetail
    risk_assessment: RiskAssessment


class AvailablePayer(BaseModel):
    """Payer with procedure count."""

    id: UUID
    name: str
    procedure_count: int = 0


class HospitalBasicInfo(BaseModel):
    """Basic hospital information."""

    id: UUID
    name: str
    system_name: Optional[str] = None
    facility_type: Optional[str] = None
    website: Optional[str] = None
    locations: list[HospitalLocation] = Field(default_factory=list)


class HospitalDetail(BaseModel):
    """Full hospital detail response."""

    hospital: HospitalBasicInfo
    data_quality: DataQualityInfo
    procedure_pricing: Optional[ProcedurePricing] = None
    available_payers: list[AvailablePayer] = Field(default_factory=list)
