"""Hospital detail and search endpoints."""

from decimal import Decimal
from typing import Optional, List
from uuid import UUID

import structlog
from fastapi import APIRouter, Query, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.schemas.hospital import (
    HospitalDetail,
    HospitalBasicInfo,
    HospitalLocation,
    DataQualityInfo,
    ProcedurePricing,
    ProcedureInfo,
    CashPrices,
    PayerRate,
    RateRatioDetail,
    RiskAssessment,
    RiskDriver,
    AvailablePayer,
)
from app.db.database import SessionLocal
from app.services.hospital import HospitalService
from app.services.hospital_matching import HospitalMatchingService

logger = structlog.get_logger()
router = APIRouter()


# Response schemas for hospital search
class HospitalSearchResult(BaseModel):
    """A hospital search result."""
    hospital_id: str
    name: str
    system_name: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    match_score: float
    match_type: str


class HospitalSearchResponse(BaseModel):
    """Response for hospital search."""
    query: str
    results: List[HospitalSearchResult]
    total_count: int


class HospitalSuggestion(BaseModel):
    """Autocomplete suggestion for hospital name."""
    id: str
    name: str
    location: str
    score: float


def get_db():
    """Database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/search", response_model=HospitalSearchResponse)
async def search_hospitals(
    q: str = Query(..., min_length=2, description="Hospital name to search for"),
    state: Optional[str] = Query(None, min_length=2, max_length=2, description="State filter (2-letter code)"),
    city: Optional[str] = Query(None, description="City filter"),
    limit: int = Query(10, ge=1, le=50, description="Maximum results to return"),
    db: Session = Depends(get_db),
):
    """
    Search for hospitals by name using fuzzy matching.

    This endpoint helps users find the correct hospital by:
    - Fuzzy matching (handles typos and variations)
    - Normalizing abbreviations (St. -> Saint, Med Ctr -> Medical Center)
    - Matching hospital system names
    - Optional filtering by state and city

    Examples:
    - `/hospitals/search?q=mayo` -> Finds "Mayo Clinic"
    - `/hospitals/search?q=st marys&state=MN` -> Finds "Saint Mary's Hospital" in Minnesota
    - `/hospitals/search?q=ucsf med ctr` -> Finds "UCSF Medical Center"
    """
    logger.info("hospital_search_request", query=q, state=state, city=city, limit=limit)

    matching_service = HospitalMatchingService(db)
    matches = matching_service.search_hospitals(
        query=q,
        limit=limit,
        state=state,
        city=city,
    )

    results = [
        HospitalSearchResult(
            hospital_id=m.hospital_id,
            name=m.name,
            system_name=m.system_name,
            address=m.address,
            city=m.city,
            state=m.state,
            zip_code=m.zip_code,
            match_score=m.match_score,
            match_type=m.match_type,
        )
        for m in matches
    ]

    return HospitalSearchResponse(
        query=q,
        results=results,
        total_count=len(results),
    )


@router.get("/suggest", response_model=List[HospitalSuggestion])
async def suggest_hospitals(
    q: str = Query(..., min_length=2, description="Partial hospital name"),
    state: Optional[str] = Query(None, min_length=2, max_length=2, description="State filter"),
    limit: int = Query(5, ge=1, le=10, description="Maximum suggestions"),
    db: Session = Depends(get_db),
):
    """
    Get autocomplete suggestions for hospital names.

    Optimized for fast typing feedback in the UI. Returns lightweight
    suggestions with just id, name, and location.

    Use this for typeahead/autocomplete input fields.
    """
    logger.debug("hospital_suggest_request", query=q, state=state)

    matching_service = HospitalMatchingService(db)
    suggestions = matching_service.get_suggestions(
        partial_query=q,
        limit=limit,
        state=state,
    )

    return [
        HospitalSuggestion(
            id=s["id"],
            name=s["name"],
            location=s["location"],
            score=s["score"],
        )
        for s in suggestions
    ]


@router.get("/{hospital_id}", response_model=HospitalDetail)
async def get_hospital(
    hospital_id: UUID,
    procedure: Optional[str] = Query(None, description="Procedure to show pricing for"),
    payer: Optional[str] = Query(None, description="Payer to filter rates"),
    db: Session = Depends(get_db),
):
    """
    Get detailed hospital information with full pricing breakdown.
    """
    logger.info("hospital_detail_request", hospital_id=str(hospital_id), procedure=procedure)

    # Use hospital service to get real data
    hospital_service = HospitalService(db)
    result = hospital_service.get_hospital_detail(hospital_id, procedure, payer)

    if not result:
        raise HTTPException(status_code=404, detail="Hospital not found")

    # Convert to response schema
    h = result["hospital"]
    dq = result["data_quality"]
    pp = result.get("procedure_pricing")
    ap = result.get("available_payers", [])

    hospital_info = HospitalBasicInfo(
        id=UUID(h["id"]),
        name=h["name"],
        system_name=h.get("system_name"),
        facility_type=h.get("facility_type"),
        website=h.get("website"),
        locations=[
            HospitalLocation(
                address=loc["address"],
                city=loc["city"],
                state=loc["state"],
                zip_code=loc["zip_code"],
                latitude=loc.get("latitude"),
                longitude=loc.get("longitude"),
                is_primary=loc.get("is_primary", False),
            )
            for loc in h.get("locations", [])
        ],
    )

    data_quality = DataQualityInfo(
        confidence_tier=dq.get("confidence_tier", "medium"),
        confidence_score=dq.get("confidence_score", 50),
        last_updated=dq.get("last_updated"),
        mrf_source=dq.get("mrf_source"),
        total_procedures=dq.get("total_procedures", 0),
        total_payers=dq.get("total_payers", 0),
        completeness=dq.get("completeness", {}),
    )

    procedure_pricing = None
    if pp:
        proc = pp["procedure"]
        cash = pp["cash_prices"]
        rr = pp["rate_ratio"]
        ra = pp["risk_assessment"]

        procedure_pricing = ProcedurePricing(
            procedure=ProcedureInfo(
                code=proc["code"],
                code_type=proc["code_type"],
                description=proc["description"],
                family=proc.get("family"),
            ),
            cash_prices=CashPrices(
                gross_charge=Decimal(str(cash["gross_charge"])) if cash.get("gross_charge") else None,
                discounted_cash=Decimal(str(cash["discounted_cash"])) if cash.get("discounted_cash") else None,
                minimum=Decimal(str(cash["minimum"])) if cash.get("minimum") else None,
                maximum=Decimal(str(cash["maximum"])) if cash.get("maximum") else None,
            ),
            negotiated_rates=[
                PayerRate(
                    payer=rate["payer"],
                    plan=rate.get("plan"),
                    rate=Decimal(str(rate["rate"])) if rate.get("rate") else None,
                    rate_type=rate.get("rate_type", "negotiated"),
                    effective_date=rate.get("effective_date"),
                )
                for rate in pp.get("negotiated_rates", [])
            ],
            rate_ratio=RateRatioDetail(
                ratio=rr.get("ratio", 1.0),
                premium_percent=rr.get("premium_percent", 0),
                baseline_type=rr.get("baseline_type", "discounted_cash"),
                baseline_value=Decimal(str(rr["baseline_value"])) if rr.get("baseline_value") else None,
                confidence=rr.get("confidence", "medium"),
            ),
            risk_assessment=RiskAssessment(
                score=ra.get("score", 5.0),
                tier=ra.get("tier", "medium"),
                tier_label=ra.get("tier_label", "Moderate Risk"),
                drivers=[
                    RiskDriver(
                        label=d.get("label", "Unknown"),
                        description=d.get("description", ""),
                        explanation=d.get("explanation"),
                    )
                    for d in ra.get("drivers", [])
                ],
                questions_to_ask=ra.get("questions_to_ask", []),
                disclaimer=ra.get("disclaimer", ""),
            ),
        )

    available_payers = [
        AvailablePayer(
            id=UUID(p["id"]),
            name=p["name"],
            procedure_count=p.get("procedure_count", 0),
        )
        for p in ap
    ]

    return HospitalDetail(
        hospital=hospital_info,
        data_quality=data_quality,
        procedure_pricing=procedure_pricing,
        available_payers=available_payers,
    )
