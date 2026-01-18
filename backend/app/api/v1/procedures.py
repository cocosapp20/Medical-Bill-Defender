"""Procedure suggestion endpoints."""

from uuid import UUID
from collections import defaultdict

import structlog
from fastapi import APIRouter, Query, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.v1.schemas.procedure import (
    ProcedureSuggestion,
    ProcedureSuggestResponse,
    ProcedureFamily,
    ProcedureCategory,
    AllProceduresResponse,
)
from app.db.database import SessionLocal


def get_db():
    """Database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

logger = structlog.get_logger()
router = APIRouter()


# Mock procedure suggestions
MOCK_PROCEDURES = [
    {
        "display": "Knee Replacement (Total)",
        "description": "Complete replacement of the knee joint with prosthetic components",
        "family_id": UUID("f1111111-1111-1111-1111-111111111111"),
        "primary_codes": ["27447"],
        "code_type": "CPT",
    },
    {
        "display": "Knee Arthroscopy",
        "description": "Minimally invasive knee surgery using a camera",
        "family_id": UUID("f2222222-2222-2222-2222-222222222222"),
        "primary_codes": ["29881", "29880"],
        "code_type": "CPT",
    },
    {
        "display": "Knee MRI",
        "description": "Magnetic resonance imaging of the knee joint",
        "family_id": UUID("f3333333-3333-3333-3333-333333333333"),
        "primary_codes": ["73721", "73722"],
        "code_type": "CPT",
    },
    {
        "display": "Hip Replacement (Total)",
        "description": "Complete replacement of the hip joint",
        "family_id": UUID("f4444444-4444-4444-4444-444444444444"),
        "primary_codes": ["27130"],
        "code_type": "CPT",
    },
    {
        "display": "Colonoscopy",
        "description": "Examination of the large intestine using a flexible scope",
        "family_id": UUID("f5555555-5555-5555-5555-555555555555"),
        "primary_codes": ["45378", "45380"],
        "code_type": "CPT",
    },
    {
        "display": "CT Scan - Abdomen",
        "description": "Computed tomography scan of the abdominal region",
        "family_id": UUID("f6666666-6666-6666-6666-666666666666"),
        "primary_codes": ["74176", "74177"],
        "code_type": "CPT",
    },
    {
        "display": "Cesarean Section (C-Section)",
        "description": "Surgical delivery of a baby through the abdomen",
        "family_id": UUID("f7777777-7777-7777-7777-777777777777"),
        "primary_codes": ["59510", "59514"],
        "code_type": "CPT",
    },
    {
        "display": "Cardiac Catheterization",
        "description": "Diagnostic procedure to examine heart blood vessels",
        "family_id": UUID("f8888888-8888-8888-8888-888888888888"),
        "primary_codes": ["93458", "93459"],
        "code_type": "CPT",
    },
]


@router.get("/suggest", response_model=ProcedureSuggestResponse)
async def suggest_procedures(
    q: str = Query(..., min_length=2, description="Search query"),
    limit: int = Query(10, ge=1, le=20, description="Max suggestions"),
):
    """
    Autocomplete for procedure search.

    Returns procedure suggestions based on the search query.
    """
    logger.info("procedure_suggest_request", query=q)

    query_lower = q.lower()

    suggestions = []
    for proc in MOCK_PROCEDURES:
        # Simple fuzzy matching on display name and description
        if query_lower in proc["display"].lower() or query_lower in proc["description"].lower():
            suggestions.append(
                ProcedureSuggestion(
                    display=proc["display"],
                    description=proc["description"],
                    procedure_family_id=proc["family_id"],
                    primary_codes=proc["primary_codes"],
                    code_type=proc["code_type"],
                    match_type="family_name",
                )
            )

    # Also check for direct code matches
    for proc in MOCK_PROCEDURES:
        for code in proc["primary_codes"]:
            if query_lower in code.lower():
                suggestions.append(
                    ProcedureSuggestion(
                        display=f"{code} - {proc['display']}",
                        description=proc["description"],
                        procedure_code=code,
                        code_type=proc["code_type"],
                        match_type="code",
                    )
                )

    # Deduplicate and limit
    seen = set()
    unique_suggestions = []
    for s in suggestions:
        key = s.display
        if key not in seen:
            seen.add(key)
            unique_suggestions.append(s)

    return ProcedureSuggestResponse(suggestions=unique_suggestions[:limit])


# Body system display name mappings
BODY_SYSTEM_DISPLAY_NAMES = {
    "cardiovascular": "Heart & Cardiovascular",
    "diagnostic": "Diagnostic Imaging",
    "digestive": "Digestive System",
    "emergency": "Emergency Care",
    "endocrine": "Endocrine System",
    "ent": "Ear, Nose & Throat",
    "eye": "Eye & Vision",
    "immunology": "Allergy & Immunology",
    "laboratory": "Laboratory Tests",
    "mental_health": "Mental Health",
    "musculoskeletal": "Orthopedic & Musculoskeletal",
    "oncology": "Cancer & Oncology",
    "orthopedic": "Orthopedic & Joint",
    "other": "Other Procedures",
    "radiology": "Imaging & Radiology",
    "rehabilitation": "Rehabilitation & Therapy",
    "renal": "Kidney & Renal",
    "reproductive": "Reproductive Health",
    "sleep": "Sleep Medicine",
    "spine": "Spine & Back",
    "urology": "Urology",
    "obstetrics": "Pregnancy & Childbirth",
    "neurological": "Neurological",
}


@router.get("/all", response_model=AllProceduresResponse)
def get_all_procedures(
    db: Session = Depends(get_db),
):
    """
    Get all available procedures grouped by body system.

    Returns all procedure families with their primary codes,
    organized by body system category.
    """
    logger.info("fetching_all_procedures")

    query = text("""
        SELECT
            pf.id,
            pf.name,
            pf.description,
            pf.body_system,
            pc.code as primary_code
        FROM procedure_families pf
        LEFT JOIN procedure_codes pc ON pc.family_id = pf.id AND pc.is_primary_for_family = true
        ORDER BY pf.body_system, pf.name
    """)

    result = db.execute(query)
    rows = result.fetchall()

    # Group by body system
    categories_dict = defaultdict(list)
    for row in rows:
        body_system = row.body_system or "General"
        proc = ProcedureFamily(
            id=row.id,
            name=row.name,
            description=row.description,
            body_system=body_system,
            primary_code=row.primary_code,
        )
        categories_dict[body_system].append(proc)

    # Convert to category list with display names
    categories = []
    for body_system, procedures in sorted(categories_dict.items()):
        # Case-insensitive lookup for display name
        display_name = BODY_SYSTEM_DISPLAY_NAMES.get(
            body_system.lower() if body_system else "general",
            body_system.replace("_", " ").title() if body_system else "General"
        )
        categories.append(
            ProcedureCategory(
                body_system=body_system,
                display_name=display_name,
                procedures=procedures,
            )
        )

    return AllProceduresResponse(
        categories=categories,
        total_count=len(rows),
    )
