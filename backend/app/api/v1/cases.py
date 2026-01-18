"""Case activation API endpoints."""

from uuid import UUID
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from app.dependencies import get_db
from app.db.models import User, UploadedBill, PaymentMethod, CaseActivation, POADocument
from app.api.v1.auth import get_current_user
from app.services.case_activation_service import CaseActivationService
from app.config import get_settings
from app.api.v1.schemas.payment import (
    ActivateCaseRequest,
    CaseActivationResponse,
    CaseActivationDetailResponse,
    RecordOutcomeRequest,
    SuccessFeeCalculation,
    POADocumentResponse,
    POADocumentTextResponse,
    PaymentTransactionResponse,
)

router = APIRouter(prefix="/cases", tags=["cases"])
settings = get_settings()


@router.post("/bills/{bill_id}/activate", response_model=CaseActivationResponse)
async def activate_case(
    bill_id: UUID,
    request: ActivateCaseRequest,
    http_request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Activate a defense case for a bill.

    This endpoint:
    1. Validates the bill belongs to the user and is analyzed
    2. Creates a POA document with the user's signature
    3. Charges the $49 refundable deposit
    4. Creates the case activation record

    The user must have a saved payment method and must sign the POA.
    """
    # Verify bill exists and belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    # Check bill is analyzed
    if bill.analysis_status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Bill must be analyzed before activating case"
        )

    # Verify payment method exists and is active
    payment_method = db.query(PaymentMethod).filter(
        PaymentMethod.id == request.payment_method_id,
        PaymentMethod.user_id == current_user.id,
        PaymentMethod.is_active == True
    ).first()

    if not payment_method:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Valid payment method required"
        )

    # Verify authorization
    if not request.authorize_fee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must authorize the success fee"
        )

    # Get client IP and user agent
    client_ip = http_request.client.host if http_request.client else "unknown"
    user_agent = http_request.headers.get("user-agent", "unknown")

    try:
        case_activation = await CaseActivationService.activate_case(
            db=db,
            user=current_user,
            bill=bill,
            payment_method=payment_method,
            poa_signature=request.poa_signature,
            patient_name=request.patient_name,
            patient_address=request.patient_address,
            ip_address=client_ip,
            user_agent=user_agent
        )

        return CaseActivationResponse.model_validate(case_activation)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/bills/{bill_id}/activation", response_model=CaseActivationDetailResponse)
async def get_case_activation(
    bill_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get case activation status for a bill.
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    case_activation = await CaseActivationService.get_case_activation(db, bill_id)

    if not case_activation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No case activation found for this bill"
        )

    # Build detailed response
    response = CaseActivationDetailResponse.model_validate(case_activation)

    # Add related data
    if case_activation.poa_document_id:
        poa = db.query(POADocument).filter(
            POADocument.id == case_activation.poa_document_id
        ).first()
        if poa:
            response.poa_document = POADocumentResponse.model_validate(poa)

    if case_activation.deposit_transaction_id:
        from app.db.models import PaymentTransaction
        deposit = db.query(PaymentTransaction).filter(
            PaymentTransaction.id == case_activation.deposit_transaction_id
        ).first()
        if deposit:
            response.deposit_transaction = PaymentTransactionResponse.model_validate(deposit)

    if case_activation.success_fee_transaction_id:
        from app.db.models import PaymentTransaction
        fee = db.query(PaymentTransaction).filter(
            PaymentTransaction.id == case_activation.success_fee_transaction_id
        ).first()
        if fee:
            response.success_fee_transaction = PaymentTransactionResponse.model_validate(fee)

    return response


@router.post("/bills/{bill_id}/outcome", response_model=CaseActivationResponse)
async def record_outcome(
    bill_id: UUID,
    request: RecordOutcomeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Record case outcome when hospital responds with revised bill.

    This endpoint:
    1. Calculates savings based on original vs final bill
    2. Updates case status (won/lost)
    3. Calculates success fee if savings achieved
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    case_activation = await CaseActivationService.get_case_activation(db, bill_id)

    if not case_activation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active case found for this bill"
        )

    try:
        updated_case = await CaseActivationService.record_case_outcome(
            db=db,
            case_activation=case_activation,
            final_bill_amount=request.final_bill_amount,
            proof_path=None  # Could add file upload here
        )

        return CaseActivationResponse.model_validate(updated_case)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/bills/{bill_id}/collect-fee", response_model=PaymentTransactionResponse)
async def collect_success_fee(
    bill_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Collect the success fee after case is won.

    The fee is automatically charged to the card on file.
    The $49 deposit is credited toward the fee.
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    case_activation = await CaseActivationService.get_case_activation(db, bill_id)

    if not case_activation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No case found for this bill"
        )

    try:
        transaction = await CaseActivationService.collect_success_fee(
            db=db,
            case_activation=case_activation,
            user=current_user
        )

        return PaymentTransactionResponse.model_validate(transaction)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.post("/bills/{bill_id}/refund-deposit", response_model=PaymentTransactionResponse)
async def refund_deposit(
    bill_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Request refund of deposit when case is lost or cancelled.
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    case_activation = await CaseActivationService.get_case_activation(db, bill_id)

    if not case_activation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No case found for this bill"
        )

    if case_activation.status not in ["lost", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Deposit can only be refunded for lost or cancelled cases"
        )

    try:
        refund = await CaseActivationService.refund_deposit(db, case_activation)

        if not refund:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No deposit to refund"
            )

        return PaymentTransactionResponse.model_validate(refund)

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )


@router.get("/bills/{bill_id}/poa", response_model=POADocumentTextResponse)
async def get_poa_document(
    bill_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get the signed POA document for a bill.
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    poa = db.query(POADocument).filter(
        POADocument.bill_id == bill_id,
        POADocument.user_id == current_user.id
    ).first()

    if not poa:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No POA document found for this bill"
        )

    return POADocumentTextResponse.model_validate(poa)


@router.get("/bills/{bill_id}/fee-calculation", response_model=SuccessFeeCalculation)
async def calculate_fee(
    bill_id: UUID,
    final_amount: float,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Preview success fee calculation for a given final bill amount.

    Use this to show users what their fee would be before recording outcome.
    """
    # Verify bill belongs to user
    bill = db.query(UploadedBill).filter(
        UploadedBill.id == bill_id,
        UploadedBill.user_id == current_user.id
    ).first()

    if not bill:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bill not found"
        )

    original_amount = bill.patient_responsibility or bill.total_billed or Decimal(0)
    savings = original_amount - Decimal(final_amount)

    if savings <= 0:
        return SuccessFeeCalculation(
            original_bill_amount=original_amount,
            final_bill_amount=Decimal(final_amount),
            savings_amount=Decimal(0),
            fee_percent=Decimal(settings.success_fee_percent),
            calculated_fee=Decimal(0),
            fee_cap=Decimal(settings.max_success_fee_cents) / 100,
            final_fee=Decimal(0),
            deposit_credit=Decimal(settings.deposit_amount_cents) / 100,
            amount_due=Decimal(0),
            offer_affirm=False
        )

    calc = CaseActivationService.calculate_success_fee(savings)

    return SuccessFeeCalculation(
        original_bill_amount=original_amount,
        final_bill_amount=Decimal(final_amount),
        savings_amount=savings,
        fee_percent=Decimal(calc["fee_percent"]),
        calculated_fee=Decimal(calc["calculated_fee"]),
        fee_cap=Decimal(calc["fee_cap"]),
        final_fee=Decimal(calc["final_fee"]),
        deposit_credit=Decimal(calc["deposit_credit"]),
        amount_due=Decimal(calc["amount_due"]),
        offer_affirm=calc["offer_affirm"]
    )


@router.get("/my-cases")
async def list_my_cases(
    status_filter: str = None,
    limit: int = 20,
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List all case activations for the current user.
    """
    query = db.query(CaseActivation).filter(
        CaseActivation.user_id == current_user.id
    )

    if status_filter:
        query = query.filter(CaseActivation.status == status_filter)

    total = query.count()
    cases = query.order_by(CaseActivation.created_at.desc()).offset(offset).limit(limit).all()

    return {
        "cases": [CaseActivationResponse.model_validate(c) for c in cases],
        "total": total,
        "limit": limit,
        "offset": offset
    }
