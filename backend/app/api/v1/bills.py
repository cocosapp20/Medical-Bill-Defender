"""Bill upload and management endpoints.

Supports both sync and async processing:
- Sync: Small bills processed immediately
- Async: Large bills queued for background processing via Celery
"""

from decimal import Decimal
from typing import Optional
from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.v1.auth import get_current_user, get_db
from app.api.v1.schemas.auth import MessageResponse
from app.api.v1.schemas.bill import (
    BillDetailResponse,
    BillListItem,
    BillListResponse,
    BillUploadResponse,
    ExtractedChargeResponse,
    BillAnalysisResponse,
)
from app.db.models import User, Hospital, TaskStatus
from app.services.bill import BillService
from app.services.bill_processor import BillProcessorService
from app.services.bill_analysis import BillAnalysisService
from app.services.hospital_matching import HospitalMatchingService


class LinkHospitalRequest(BaseModel):
    """Request to link a bill to a hospital."""
    hospital_id: UUID


class HospitalInfo(BaseModel):
    """Basic hospital info for response."""
    id: UUID
    name: str
    city: Optional[str] = None
    state: Optional[str] = None
    match_score: Optional[float] = None
    match_type: Optional[str] = None


class AsyncUploadResponse(BaseModel):
    """Response for async bill upload."""
    bill_id: UUID
    task_id: str
    status: str
    message: str


logger = structlog.get_logger()
router = APIRouter()


# Size threshold for async processing (5MB)
ASYNC_SIZE_THRESHOLD = 5 * 1024 * 1024


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_bill(
    file: UploadFile = File(...),
    async_processing: bool = Query(True, description="Use async background processing"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Upload a new medical bill for analysis.

    Accepts PDF, JPG, and PNG files up to 20MB.

    Processing modes:
    - async_processing=True (default): Bill is saved and queued for background
      processing. Returns immediately with a task_id for status polling.
    - async_processing=False: Bill is processed synchronously. May timeout for
      large files.

    Large files (>5MB) are always processed asynchronously.
    """
    bill_service = BillService(db)

    try:
        bill = await bill_service.upload_bill(current_user, file)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Force async for large files
    if bill.file_size_bytes and bill.file_size_bytes > ASYNC_SIZE_THRESHOLD:
        async_processing = True

    if async_processing:
        # Queue for background processing
        from app.tasks.audit_tasks import run_bill_autopsy
        from app.api.v1.tasks import create_task_record

        # Dispatch Celery task
        task = run_bill_autopsy.delay(str(bill.id), bill.file_path)

        # Create task tracking record
        task_status = create_task_record(
            db=db,
            celery_task_id=task.id,
            task_name="audit_tasks.run_bill_autopsy",
            task_type="audit",
            user_id=current_user.id,
            bill_id=bill.id,
            queue="user_facing",
        )

        logger.info(
            "Bill queued for async processing",
            bill_id=str(bill.id),
            task_id=task.id,
            user_id=str(current_user.id),
        )

        return AsyncUploadResponse(
            bill_id=bill.id,
            task_id=task.id,
            status="processing",
            message="Bill uploaded and queued for analysis. Poll /tasks/{task_id} for status.",
        )

    # Sync processing (legacy behavior)
    return BillUploadResponse.model_validate(bill)


@router.get("", response_model=BillListResponse)
async def list_bills(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get paginated list of user's uploaded bills.

    Optionally filter by status: pending, processing, completed, failed
    """
    bill_service = BillService(db)
    bills, total = bill_service.get_user_bills(
        user_id=current_user.id,
        page=page,
        page_size=page_size,
        status=status,
    )

    return BillListResponse(
        bills=[BillListItem.model_validate(bill) for bill in bills],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/stats")
async def get_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get statistics for user's bills.

    Returns counts and totals for bills, issues, savings, and disputes.
    """
    bill_service = BillService(db)
    return bill_service.get_user_stats(current_user.id)


@router.get("/{bill_id}", response_model=BillDetailResponse)
async def get_bill(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get detailed information about a specific bill.

    Includes extracted charges and analysis results if available.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Build response with related data
    response_data = {
        "id": bill.id,
        "user_id": bill.user_id,
        "filename": bill.filename,
        "file_type": bill.file_type,
        "file_size_bytes": bill.file_size_bytes,
        "upload_status": bill.upload_status,
        "ocr_status": bill.ocr_status,
        "analysis_status": bill.analysis_status,
        "provider_name": bill.provider_name,
        "provider_address": bill.provider_address,
        "service_date": bill.service_date,
        "statement_date": bill.statement_date,
        "account_number": bill.account_number,
        "total_billed": bill.total_billed,
        "insurance_paid": bill.insurance_paid,
        "patient_responsibility": bill.patient_responsibility,
        "ocr_confidence": bill.ocr_confidence,
        "charges": [ExtractedChargeResponse.model_validate(c) for c in bill.charges],
        "analysis": BillAnalysisResponse.model_validate(bill.analysis) if bill.analysis else None,
        "created_at": bill.created_at,
        "updated_at": bill.updated_at,
    }

    return BillDetailResponse(**response_data)


@router.delete("/{bill_id}", response_model=MessageResponse)
async def delete_bill(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Delete a bill and all associated data.

    This permanently removes the bill, extracted charges, analysis, and dispute letters.
    """
    bill_service = BillService(db)
    deleted = bill_service.delete_bill(bill_id, current_user.id)

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    return MessageResponse(message="Bill deleted successfully")


@router.post("/{bill_id}/process", response_model=BillDetailResponse)
async def process_bill(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Trigger OCR processing for a bill.

    This will extract text from the bill using OCR and parse the structured data.
    The bill must have been uploaded but not yet processed.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Check if already processed
    if bill.ocr_status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bill has already been processed. Use /reanalyze to reprocess.",
        )

    # Process the bill
    processor = BillProcessorService(db)
    try:
        processed_bill = await processor.process_bill(bill_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception as e:
        logger.error("Bill processing failed", bill_id=str(bill_id), error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bill processing failed",
        )

    # Build response with related data
    response_data = {
        "id": processed_bill.id,
        "user_id": processed_bill.user_id,
        "filename": processed_bill.filename,
        "file_type": processed_bill.file_type,
        "file_size_bytes": processed_bill.file_size_bytes,
        "upload_status": processed_bill.upload_status,
        "ocr_status": processed_bill.ocr_status,
        "analysis_status": processed_bill.analysis_status,
        "provider_name": processed_bill.provider_name,
        "provider_address": processed_bill.provider_address,
        "service_date": processed_bill.service_date,
        "statement_date": processed_bill.statement_date,
        "account_number": processed_bill.account_number,
        "total_billed": processed_bill.total_billed,
        "insurance_paid": processed_bill.insurance_paid,
        "patient_responsibility": processed_bill.patient_responsibility,
        "ocr_confidence": processed_bill.ocr_confidence,
        "charges": [ExtractedChargeResponse.model_validate(c) for c in processed_bill.charges],
        "analysis": None,
        "created_at": processed_bill.created_at,
        "updated_at": processed_bill.updated_at,
    }

    return BillDetailResponse(**response_data)


@router.get("/{bill_id}/status")
async def get_bill_status(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get the current processing status of a bill.

    Returns status of upload, OCR, and analysis stages.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    processor = BillProcessorService(db)
    return processor.get_processing_status(bill_id)


@router.post("/{bill_id}/reanalyze", response_model=MessageResponse)
async def reanalyze_bill(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Request re-analysis of a bill.

    This will queue the bill for OCR and analysis processing again.
    Useful if market data has been updated.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Reset status to trigger reprocessing
    bill.ocr_status = "pending"
    bill.analysis_status = "pending"
    db.commit()

    logger.info("bill_reanalysis_requested", bill_id=str(bill_id), user_id=str(current_user.id))

    return MessageResponse(message="Bill queued for re-analysis")


@router.post("/{bill_id}/analyze", response_model=BillAnalysisResponse)
async def analyze_bill(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Run analysis on a bill.

    Compares extracted charges against market rates, identifies overcharges,
    and generates recommendations for saving money.

    The bill must have completed OCR processing first.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Check if OCR is complete
    if bill.ocr_status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bill must complete OCR processing before analysis. Call /process first.",
        )

    # Run analysis
    analysis_service = BillAnalysisService(db)
    try:
        analysis = analysis_service.analyze_bill(bill_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
    except Exception as e:
        logger.error("Bill analysis failed", bill_id=str(bill_id), error=str(e))
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Bill analysis failed",
        )

    return BillAnalysisResponse.model_validate(analysis)


@router.get("/{bill_id}/analysis/summary")
async def get_analysis_summary(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get a summary of the bill analysis.

    Returns key metrics like risk score, potential savings, and finding counts.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    analysis_service = BillAnalysisService(db)
    return analysis_service.get_analysis_summary(bill_id)


@router.get("/{bill_id}/hospital", response_model=Optional[HospitalInfo])
async def get_bill_hospital(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get the hospital linked to a bill.

    Returns the matched hospital info if available, or null if no hospital is linked.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    if not bill.hospital_id:
        return None

    hospital = db.query(Hospital).filter(Hospital.id == bill.hospital_id).first()
    if not hospital:
        return None

    # Get primary location
    primary_location = None
    for loc in hospital.locations:
        if loc.is_primary:
            primary_location = loc
            break
    if not primary_location and hospital.locations:
        primary_location = hospital.locations[0]

    return HospitalInfo(
        id=hospital.id,
        name=hospital.name,
        city=primary_location.city if primary_location else None,
        state=primary_location.state if primary_location else None,
        match_score=float(bill.hospital_match_score) if bill.hospital_match_score else None,
        match_type=bill.hospital_match_type,
    )


@router.post("/{bill_id}/hospital", response_model=HospitalInfo)
async def link_hospital(
    bill_id: UUID,
    request: LinkHospitalRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Manually link a hospital to a bill.

    Use this when the automatic matching didn't find a match or found the wrong one.
    The user selects a hospital from search results and links it here.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Verify the hospital exists
    hospital = db.query(Hospital).filter(Hospital.id == request.hospital_id).first()
    if not hospital:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Hospital not found",
        )

    # Link the hospital
    bill.hospital_id = hospital.id
    bill.hospital_match_score = Decimal("100.00")  # Manual = 100% confidence
    bill.hospital_match_type = "manual"
    db.commit()

    logger.info(
        "Hospital manually linked to bill",
        bill_id=str(bill_id),
        hospital_id=str(hospital.id),
        hospital_name=hospital.name,
        user_id=str(current_user.id),
    )

    # Get primary location
    primary_location = None
    for loc in hospital.locations:
        if loc.is_primary:
            primary_location = loc
            break
    if not primary_location and hospital.locations:
        primary_location = hospital.locations[0]

    return HospitalInfo(
        id=hospital.id,
        name=hospital.name,
        city=primary_location.city if primary_location else None,
        state=primary_location.state if primary_location else None,
        match_score=100.0,
        match_type="manual",
    )


@router.delete("/{bill_id}/hospital", response_model=MessageResponse)
async def unlink_hospital(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Remove the hospital link from a bill.

    This clears the hospital association so automatic matching can be tried again.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    if not bill.hospital_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No hospital is linked to this bill",
        )

    logger.info(
        "Hospital unlinked from bill",
        bill_id=str(bill_id),
        hospital_id=str(bill.hospital_id),
        user_id=str(current_user.id),
    )

    bill.hospital_id = None
    bill.hospital_match_score = None
    bill.hospital_match_type = None
    db.commit()

    return MessageResponse(message="Hospital unlinked from bill")


@router.get("/{bill_id}/hospital/suggestions")
async def get_hospital_suggestions(
    bill_id: UUID,
    limit: int = Query(5, ge=1, le=10),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get hospital suggestions for a bill based on its provider name.

    Returns potential hospital matches ranked by match score.
    Use this to help users find and link the correct hospital.
    """
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    if not bill.provider_name:
        return {
            "provider_name": None,
            "suggestions": [],
            "message": "No provider name extracted from bill",
        }

    # Get suggestions based on provider name
    matching_service = HospitalMatchingService(db)
    matches = matching_service.search_hospitals(
        query=bill.provider_name,
        limit=limit,
    )

    return {
        "provider_name": bill.provider_name,
        "suggestions": [
            {
                "hospital_id": m.hospital_id,
                "name": m.name,
                "system_name": m.system_name,
                "city": m.city,
                "state": m.state,
                "match_score": m.match_score,
                "match_type": m.match_type,
            }
            for m in matches
        ],
    }
