"""Dispute letter and appeal guidance endpoints."""

from datetime import datetime
from typing import Optional
from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.v1.auth import get_current_user, get_db
from app.api.v1.schemas.auth import MessageResponse
from app.api.v1.schemas.bill import (
    DisputeLetterGenerateRequest,
    DisputeLetterResponse,
    DisputeLetterUpdate,
    AppealGuidanceResponse,
    GuidanceStepResponse,
    DocumentChecklistResponse,
    EscalationPathResponse,
)
from app.db.models import User
from app.services.bill import BillService
from app.services.dispute_generator import DisputeLetterGenerator
from app.services.appeal_guidance import AppealGuidanceService

logger = structlog.get_logger()
router = APIRouter()


@router.post("/{bill_id}/letters", response_model=DisputeLetterResponse, status_code=status.HTTP_201_CREATED)
async def generate_dispute_letter(
    bill_id: UUID,
    request: DisputeLetterGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Generate a dispute letter for a bill.

    Letter types:
    - overcharge: Dispute charges exceeding market rates
    - billing_error: Dispute duplicate or incorrect charges
    - insurance_appeal: Appeal insurance claim denial
    - gfe_dispute: Dispute based on Good Faith Estimate variance (No Surprises Act)
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Check if analysis is complete for overcharge letters
    if request.letter_type == "overcharge" and bill.analysis_status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bill must be analyzed before generating overcharge dispute letter. Call /analyze first.",
        )

    # Build context from request
    context = {}
    if request.patient_name:
        context["patient_name"] = request.patient_name
    if request.patient_address:
        context["patient_address"] = request.patient_address
    if request.error_description:
        context["error_description"] = request.error_description
    if request.insurance_company:
        context["insurance_company"] = request.insurance_company
    if request.policy_number:
        context["policy_number"] = request.policy_number
    if request.claim_number:
        context["claim_number"] = request.claim_number
    if request.denial_reason:
        context["denial_reason"] = request.denial_reason
    if request.medical_necessity:
        context["medical_necessity"] = request.medical_necessity
    if request.gfe_amount:
        context["gfe_amount"] = request.gfe_amount
    if request.gfe_date:
        context["gfe_date"] = request.gfe_date

    # Generate letter
    generator = DisputeLetterGenerator(db)
    try:
        letter = generator.generate_letter(
            bill_id=bill_id,
            letter_type=request.letter_type,
            additional_context=context if context else None,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    logger.info(
        "dispute_letter_generated",
        bill_id=str(bill_id),
        letter_type=request.letter_type,
        letter_id=str(letter.id),
        user_id=str(current_user.id),
    )

    return DisputeLetterResponse.model_validate(letter)


@router.get("/{bill_id}/letters", response_model=list[DisputeLetterResponse])
async def list_dispute_letters(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get all dispute letters for a bill.

    Returns letters ordered by creation date (newest first).
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    generator = DisputeLetterGenerator(db)
    letters = generator.get_letters_for_bill(bill_id)

    return [DisputeLetterResponse.model_validate(letter) for letter in letters]


@router.get("/{bill_id}/letters/{letter_id}", response_model=DisputeLetterResponse)
async def get_dispute_letter(
    bill_id: UUID,
    letter_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get a specific dispute letter.

    Marks the letter as downloaded on first access.
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    generator = DisputeLetterGenerator(db)
    letter = generator.get_letter(letter_id)

    if not letter or letter.bill_id != bill_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter not found",
        )

    # Mark as downloaded if first access
    if not letter.downloaded_at:
        letter = generator.mark_downloaded(letter_id)

    return DisputeLetterResponse.model_validate(letter)


@router.put("/{bill_id}/letters/{letter_id}", response_model=DisputeLetterResponse)
async def update_dispute_letter(
    bill_id: UUID,
    letter_id: UUID,
    update: DisputeLetterUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Update a dispute letter's status.

    Use this to track when the letter was sent and any responses received.
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    generator = DisputeLetterGenerator(db)
    letter = generator.get_letter(letter_id)

    if not letter or letter.bill_id != bill_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter not found",
        )

    try:
        updated_letter = generator.update_letter_status(
            letter_id=letter_id,
            sent_at=update.sent_at,
            response_received=update.response_received,
            response_date=update.response_date,
            response_notes=update.response_notes,
            outcome=update.outcome,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    logger.info(
        "dispute_letter_updated",
        letter_id=str(letter_id),
        outcome=update.outcome,
        user_id=str(current_user.id),
    )

    return DisputeLetterResponse.model_validate(updated_letter)


@router.delete("/{bill_id}/letters/{letter_id}", response_model=MessageResponse)
async def delete_dispute_letter(
    bill_id: UUID,
    letter_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Delete a dispute letter.
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    generator = DisputeLetterGenerator(db)
    letter = generator.get_letter(letter_id)

    if not letter or letter.bill_id != bill_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Letter not found",
        )

    db.delete(letter)
    db.commit()

    return MessageResponse(message="Letter deleted successfully")


@router.get("/{bill_id}/guidance", response_model=AppealGuidanceResponse)
async def get_appeal_guidance(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get appeal guidance for a bill.

    Returns step-by-step instructions, document checklists,
    escalation paths, talking points, and legal rights information.
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    # Get guidance
    guidance_service = AppealGuidanceService(db)
    try:
        guidance = guidance_service.get_guidance(bill_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Convert dataclasses to response models
    steps = [
        GuidanceStepResponse(
            step_number=s.step_number,
            title=s.title,
            description=s.description,
            action_items=s.action_items,
            tips=s.tips,
            timeline=s.timeline,
        )
        for s in guidance.steps
    ]

    document_checklist = DocumentChecklistResponse(
        required=guidance.document_checklist.required,
        recommended=guidance.document_checklist.recommended,
        optional=guidance.document_checklist.optional,
    )

    escalation_paths = [
        EscalationPathResponse(
            name=e.name,
            description=e.description,
            when_to_use=e.when_to_use,
            contact_info=e.contact_info,
            website=e.website,
        )
        for e in guidance.escalation_paths
    ]

    return AppealGuidanceResponse(
        bill_id=guidance.bill_id,
        risk_tier=guidance.risk_tier,
        estimated_savings=guidance.estimated_savings,
        recommended_approach=guidance.recommended_approach,
        steps=steps,
        document_checklist=document_checklist,
        escalation_paths=escalation_paths,
        key_talking_points=guidance.key_talking_points,
        legal_rights=guidance.legal_rights,
    )


@router.get("/{bill_id}/guidance/summary")
async def get_guidance_summary(
    bill_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Get a summary of the appeal guidance for a bill.

    Returns key metrics without full step-by-step details.
    """
    # Verify bill ownership
    bill_service = BillService(db)
    bill = bill_service.get_bill(bill_id, current_user.id)

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found",
        )

    guidance_service = AppealGuidanceService(db)
    try:
        summary = guidance_service.get_guidance_summary(bill_id)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    return summary
