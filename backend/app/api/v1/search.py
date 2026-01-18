"""Search endpoints."""

from decimal import Decimal
from typing import Optional
from uuid import UUID

import structlog
from fastapi import APIRouter, Query, Depends
from sqlalchemy.orm import Session

from app.api.v1.schemas.search import (
    SearchResponse,
    SearchResult,
    QueryInfo,
    SearchMeta,
    BaselineInfo,
    PricingInfo,
    RateRatioInfo,
    ConfidenceInfo,
    RiskScoreInfo,
)
from app.db.database import SessionLocal
from app.db.models import Payer, NegotiatedRate
from app.services.search import SearchService
from pydantic import BaseModel
from sqlalchemy import func

logger = structlog.get_logger()
router = APIRouter()


class PayerInfo(BaseModel):
    """Payer information for dropdown selection."""
    id: str
    name: str
    display_name: str
    rate_count: int


class PayersResponse(BaseModel):
    """Response with available payers."""
    payers: list[PayerInfo]


def get_db():
    """Database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("", response_model=SearchResponse)
async def search_hospitals(
    procedure: str = Query(..., min_length=2, description="Procedure name or code"),
    payer: Optional[str] = Query(None, description="Insurance payer name"),
    zip: str = Query(..., min_length=5, max_length=10, description="ZIP code"),
    radius_miles: int = Query(50, ge=1, le=100, description="Search radius"),
    limit: int = Query(20, ge=1, le=50, description="Max results"),
    sort_by: str = Query("risk", description="Sort order: distance, price_low, price_high, risk"),
    db: Session = Depends(get_db),
):
    """
    Search for hospital pricing by procedure and location.

    Returns hospitals within the specified radius with pricing information,
    rate comparisons, confidence scores, and risk assessments.
    """
    logger.info(
        "search_request",
        procedure=procedure,
        payer=payer,
        zip=zip,
        radius_miles=radius_miles,
    )

    # Use search service to query real database
    search_service = SearchService(db)
    raw_results = search_service.search_hospitals(
        procedure=procedure,
        zip_code=zip,
        payer=payer,
        radius_miles=radius_miles,
        limit=limit,
        sort_by=sort_by,
    )

    # Convert to response schema
    results = []
    for r in raw_results.get("results", []):
        pricing = r.get("pricing", {})
        rate_ratio = r.get("rate_ratio", {})
        confidence = r.get("confidence", {})
        risk_score = r.get("risk_score", {})

        result = SearchResult(
            hospital_id=UUID(r["hospital_id"]),
            hospital_name=r["hospital_name"],
            system_name=r.get("system_name"),
            distance_miles=r["distance_miles"],
            address=r.get("address", ""),
            latitude=r.get("latitude"),
            longitude=r.get("longitude"),
            pricing=PricingInfo(
                cash_price=Decimal(str(pricing.get("cash_price"))) if pricing.get("cash_price") else None,
                cash_price_range=pricing.get("cash_price_range"),
                negotiated_rate=Decimal(str(pricing.get("negotiated_rate"))) if pricing.get("negotiated_rate") else None,
                negotiated_rate_available=pricing.get("negotiated_rate_available", False),
                billing_class=pricing.get("billing_class", "facility"),
                includes_professional_fee=pricing.get("includes_professional_fee", False),
            ),
            rate_ratio=RateRatioInfo(
                ratio=rate_ratio.get("ratio", 1.0),
                premium_percent=rate_ratio.get("premium_percent", 0.0),
                baseline_type=rate_ratio.get("baseline_type", "cash_price"),
                baseline_value=Decimal(str(rate_ratio.get("baseline_value"))) if rate_ratio.get("baseline_value") else None,
                interpretation=rate_ratio.get("interpretation", ""),
            ),
            confidence=ConfidenceInfo(
                tier=confidence.get("tier", "medium"),
                score=confidence.get("score", 50),
                last_updated=confidence.get("last_updated"),
                warnings=confidence.get("warnings", []),
            ),
            risk_score=RiskScoreInfo(
                score=risk_score.get("score", 5.0),
                tier=risk_score.get("tier", "medium"),
                tier_label=risk_score.get("tier_label", "Moderate Risk"),
                top_drivers=risk_score.get("top_drivers", []),
            ),
        )
        results.append(result)

    query_info = raw_results.get("query", {})
    meta_info = raw_results.get("meta", {})
    baseline_info = meta_info.get("baseline_info")

    return SearchResponse(
        query=QueryInfo(
            procedure_interpreted=query_info.get("procedure_interpreted", procedure),
            procedure_codes=query_info.get("procedure_codes", []),
            payer_matched=query_info.get("payer_matched"),
            location=query_info.get("location", {"zip": zip, "city": "California", "state": "CA"}),
            radius_miles=query_info.get("radius_miles", radius_miles),
        ),
        results=results,
        meta=SearchMeta(
            total_results=meta_info.get("total_results", len(results)),
            returned=meta_info.get("returned", len(results)),
            baseline_info=BaselineInfo(
                procedure=baseline_info.get("procedure", procedure) if baseline_info else procedure,
                regional_median=Decimal(str(baseline_info.get("regional_median"))) if baseline_info and baseline_info.get("regional_median") else None,
                sample_size=baseline_info.get("sample_size", 0) if baseline_info else 0,
            ) if baseline_info else None,
        ),
    )


@router.get("/payers", response_model=PayersResponse)
async def get_payers(db: Session = Depends(get_db)):
    """
    Get list of available insurance payers.

    Returns payers that have negotiated rate data, sorted by number of rates.
    """
    # Query payers with their rate counts
    payer_rates = (
        db.query(
            Payer.id,
            Payer.canonical_name,
            Payer.display_name,
            func.count(NegotiatedRate.id).label("rate_count")
        )
        .outerjoin(NegotiatedRate, Payer.id == NegotiatedRate.payer_id)
        .group_by(Payer.id, Payer.canonical_name, Payer.display_name)
        .order_by(func.count(NegotiatedRate.id).desc())
        .all()
    )

    payers = []
    for payer_id, canonical_name, display_name, rate_count in payer_rates:
        # Only include payers with some rate data
        if rate_count > 0:
            payers.append(PayerInfo(
                id=str(payer_id),
                name=canonical_name,
                display_name=display_name or canonical_name,
                rate_count=rate_count
            ))

    return PayersResponse(payers=payers)
