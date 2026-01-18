"""Admin endpoints for data ingestion."""

from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

import structlog
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.dependencies import verify_admin_key

logger = structlog.get_logger()
router = APIRouter()


class IngestRequest(BaseModel):
    """Request to trigger hospital data ingestion."""
    hospital_id: UUID
    force: bool = False


class IngestResponse(BaseModel):
    """Response after queuing ingestion job."""
    ingestion_run_id: UUID
    status: str
    message: str


class IngestionRunInfo(BaseModel):
    """Information about an ingestion run."""
    id: UUID
    hospital_id: UUID
    hospital_name: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    records_processed: int = 0
    records_inserted: int = 0
    records_failed: int = 0
    adapter_used: Optional[str] = None


class IngestionRunsResponse(BaseModel):
    """List of ingestion runs."""
    runs: list[IngestionRunInfo]


# Mock ingestion runs
MOCK_RUNS = [
    {
        "id": UUID("aaaa1111-1111-1111-1111-111111111111"),
        "hospital_id": UUID("11111111-1111-1111-1111-111111111111"),
        "hospital_name": "UCSF Medical Center",
        "status": "success",
        "started_at": datetime(2024, 1, 15, 10, 30, 0),
        "completed_at": datetime(2024, 1, 15, 10, 45, 0),
        "records_processed": 5420,
        "records_inserted": 5100,
        "records_failed": 320,
        "adapter_used": "cms_standard_json",
    },
    {
        "id": UUID("aaaa2222-2222-2222-2222-222222222222"),
        "hospital_id": UUID("22222222-2222-2222-2222-222222222222"),
        "hospital_name": "Kaiser San Francisco",
        "status": "success",
        "started_at": datetime(2024, 1, 14, 8, 0, 0),
        "completed_at": datetime(2024, 1, 14, 8, 22, 0),
        "records_processed": 3800,
        "records_inserted": 3750,
        "records_failed": 50,
        "adapter_used": "cms_standard_csv",
    },
]


@router.post("/ingest", response_model=IngestResponse, dependencies=[Depends(verify_admin_key)])
async def trigger_ingestion(request: IngestRequest):
    """
    Trigger data ingestion for a hospital.

    Requires admin API key in X-Admin-Key header.
    """
    logger.info("ingestion_triggered", hospital_id=str(request.hospital_id), force=request.force)

    # In production, this would queue a background job
    # For MVP, we just return a mock response
    run_id = uuid4()

    return IngestResponse(
        ingestion_run_id=run_id,
        status="queued",
        message="Ingestion job queued successfully. Check /admin/ingestion-runs for status.",
    )


@router.get("/ingestion-runs", response_model=IngestionRunsResponse, dependencies=[Depends(verify_admin_key)])
async def list_ingestion_runs(
    hospital_id: Optional[UUID] = None,
    status: Optional[str] = None,
    limit: int = 20,
):
    """
    List ingestion runs with optional filters.

    Requires admin API key in X-Admin-Key header.
    """
    runs = MOCK_RUNS.copy()

    if hospital_id:
        runs = [r for r in runs if r["hospital_id"] == hospital_id]

    if status:
        runs = [r for r in runs if r["status"] == status]

    return IngestionRunsResponse(
        runs=[IngestionRunInfo(**r) for r in runs[:limit]]
    )


@router.get("/health")
async def admin_health():
    """Admin health check (no auth required)."""
    return {
        "status": "healthy",
        "service": "admin",
        "timestamp": datetime.utcnow().isoformat(),
    }
