"""Search-related schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class PricingInfo(BaseModel):
    """Pricing information for a search result."""

    cash_price: Optional[float] = None
    cash_price_range: Optional[dict] = None  # {"min": float, "max": float}
    negotiated_rate: Optional[float] = None
    negotiated_rate_available: bool = False
    billing_class: Optional[str] = None
    includes_professional_fee: bool = False


class RateRatioInfo(BaseModel):
    """Rate ratio comparison information."""

    ratio: Optional[float] = None
    premium_percent: Optional[float] = None
    baseline_type: Optional[str] = None
    baseline_value: Optional[float] = None
    interpretation: str = "Insufficient data"


class ConfidenceInfo(BaseModel):
    """Data confidence information."""

    tier: str = "low"  # high, medium, low
    score: int = 0
    last_updated: Optional[date] = None
    warnings: list[str] = Field(default_factory=list)


class RiskScoreInfo(BaseModel):
    """Risk score summary."""

    score: float = 5.0
    tier: str = "medium"  # low, medium, high
    tier_label: str = "Moderate Risk"
    top_drivers: list[str] = Field(default_factory=list)


class SearchResult(BaseModel):
    """Individual search result."""

    hospital_id: UUID
    hospital_name: str
    system_name: Optional[str] = None
    distance_miles: float
    address: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    pricing: PricingInfo
    rate_ratio: RateRatioInfo
    confidence: ConfidenceInfo
    risk_score: RiskScoreInfo


class QueryInfo(BaseModel):
    """Information about how the query was interpreted."""

    procedure_interpreted: str
    procedure_codes: list[str]
    payer_matched: Optional[str] = None
    location: dict  # {"zip": str, "city": str, "state": str}
    radius_miles: int


class BaselineInfo(BaseModel):
    """Information about the baseline used for comparisons."""

    procedure: str
    regional_median: Optional[float] = None
    sample_size: int = 0


class SearchMeta(BaseModel):
    """Search response metadata."""

    total_results: int
    returned: int
    baseline_info: Optional[BaselineInfo] = None


class SearchResponse(BaseModel):
    """Full search response."""

    query: QueryInfo
    results: list[SearchResult]
    meta: SearchMeta


class SearchRequest(BaseModel):
    """Search request parameters (for documentation)."""

    procedure: str = Field(..., description="Procedure name or CPT/HCPCS code")
    payer: Optional[str] = Field(None, description="Insurance payer name")
    zip: str = Field(..., description="ZIP code for location search")
    radius_miles: int = Field(50, ge=1, le=100, description="Search radius in miles")
    limit: int = Field(20, ge=1, le=50, description="Maximum results")
    sort_by: str = Field("distance", description="Sort order: distance, price_low, price_high, confidence")
