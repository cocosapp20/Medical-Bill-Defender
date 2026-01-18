"""
Audit Tasks - User-Facing Background Jobs

These tasks handle the bill analysis workflow:
1. OCR processing (extract text from uploaded bills)
2. Bill autopsy (run the 100% Knockdown Protocol)
3. Notifications (email users when analysis is ready)

Queue: user_facing (must be fast, <1 minute typical)
"""

import logging
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Optional
from uuid import UUID

from celery import shared_task

from app.db.database import SessionLocal
from app.db.models import (
    UploadedBill, ExtractedCharge, BillAnalysis, TaskStatus, User
)

logger = logging.getLogger(__name__)


def update_task_progress(task_id: str, progress: int, message: str):
    """Update task progress in the database."""
    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()
        if task_status:
            task_status.progress = progress
            task_status.progress_message = message
            db.commit()
    finally:
        db.close()


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def run_bill_autopsy(self, bill_id: str, s3_path: Optional[str] = None):
    """
    Run the complete bill autopsy - the 100% Knockdown Protocol.

    This task:
    1. Runs OCR if needed (or uses existing extracted text)
    2. Parses line items from the bill
    3. Runs all 5 defense filters
    4. Stores analysis results
    5. Sends notification to user

    Args:
        bill_id: UUID of the uploaded bill
        s3_path: Optional S3 path to the bill file

    Returns:
        dict with analysis summary
    """
    db = SessionLocal()
    try:
        logger.info(f"Starting bill autopsy for bill_id={bill_id}")
        update_task_progress(self.request.id, 5, "Loading bill data...")

        # Get the bill
        bill = db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        # Update bill status
        bill.analysis_status = "processing"
        db.commit()

        # Step 1: OCR Processing (if not already done)
        update_task_progress(self.request.id, 10, "Processing OCR...")
        if bill.ocr_status != "completed":
            try:
                ocr_result = _run_ocr(db, bill, s3_path)
                bill.ocr_status = "completed"
                bill.raw_text = ocr_result.get("text", "")
                bill.ocr_confidence = ocr_result.get("confidence", 0)
                db.commit()
            except Exception as e:
                logger.error(f"OCR failed for bill {bill_id}: {e}")
                bill.ocr_status = "failed"
                db.commit()
                raise

        # Step 2: Parse Line Items
        update_task_progress(self.request.id, 30, "Extracting line items...")
        line_items = _parse_bill_line_items(db, bill)

        # Step 3: Run the 100% Knockdown Protocol
        update_task_progress(self.request.id, 50, "Running defense analysis...")
        from app.services.bill_audit import BillAuditController

        controller = BillAuditController(db)

        # Get user info for charity care check
        user = db.query(User).filter(User.id == bill.user_id).first()

        # Prepare line items for audit
        audit_items = [
            {
                "cpt_code": item.procedure_code or "",
                "description": item.description or "",
                "amount": float(item.total_price or 0),
                "quantity": item.quantity or 1,
                "service_date": item.service_date or bill.service_date,
            }
            for item in line_items
        ]

        # Run the audit
        audit_result = controller.audit_bill(
            bill_amount=bill.total_billed or Decimal("0"),
            provider_name=bill.provider_name or "Unknown",
            service_date=bill.service_date or datetime.now().date(),
            line_items=audit_items,
            annual_income=Decimal("50000"),  # TODO: Get from user profile
            household_size=2,  # TODO: Get from user profile
            is_emergency=False,  # TODO: Detect from bill
            facility_in_network=True,  # TODO: Get from user
        )

        # Step 4: Store Analysis Results
        update_task_progress(self.request.id, 80, "Saving analysis results...")

        # Create or update bill analysis
        analysis = db.query(BillAnalysis).filter(
            BillAnalysis.bill_id == bill_id
        ).first()

        if not analysis:
            analysis = BillAnalysis(bill_id=UUID(bill_id))
            db.add(analysis)

        analysis.total_charges = bill.total_billed
        analysis.total_line_items = len(line_items)
        analysis.flagged_line_items = audit_result.coding_errors_found + audit_result.nsa_violations_found
        analysis.total_flagged_amount = audit_result.total_disputable_amount
        analysis.potential_savings_low = audit_result.estimated_savings * Decimal("0.8")
        analysis.potential_savings_high = audit_result.estimated_savings

        # Risk scoring
        if audit_result.coding_errors_found > 0 or audit_result.nsa_violations_found > 0:
            analysis.overall_risk_score = Decimal("8.0")
            analysis.risk_tier = "high"
        elif audit_result.overcharge_percent > 100:
            analysis.overall_risk_score = Decimal("6.0")
            analysis.risk_tier = "medium"
        else:
            analysis.overall_risk_score = Decimal("3.0")
            analysis.risk_tier = "low"

        # Store detailed findings
        analysis.findings = {
            "primary_strategy": audit_result.primary_strategy.value,
            "primary_summary": audit_result.primary_summary,
            "confidence_level": audit_result.confidence_level,
            "coding_errors": audit_result.coding_errors_found,
            "nsa_violations": audit_result.nsa_violations_found,
            "overcharge_percent": audit_result.overcharge_percent,
            "filters": [
                {
                    "name": fr.filter_name,
                    "number": fr.filter_number,
                    "applicable": fr.applicable,
                    "severity": fr.severity.value,
                    "summary": fr.summary,
                    "disputed_amount": float(fr.disputed_amount),
                }
                for fr in audit_result.filter_results
            ],
        }

        analysis.recommendations = {
            "actions": audit_result.recommended_actions,
            "timeline": audit_result.timeline,
            "dispute_letter": audit_result.dispute_letter,
            "negotiation_script": audit_result.negotiation_script,
        }

        # Update bill status
        bill.analysis_status = "completed"
        db.commit()

        # Step 5: Send notification
        update_task_progress(self.request.id, 95, "Sending notification...")
        if user and user.email:
            send_notification.delay(
                user_id=str(user.id),
                notification_type="analysis_complete",
                data={
                    "bill_id": str(bill_id),
                    "primary_strategy": audit_result.primary_strategy.value,
                    "estimated_savings": float(audit_result.estimated_savings),
                }
            )

        update_task_progress(self.request.id, 100, "Analysis complete!")

        logger.info(f"Bill autopsy complete for bill_id={bill_id}")

        return {
            "status": "success",
            "bill_id": str(bill_id),
            "primary_strategy": audit_result.primary_strategy.value,
            "estimated_savings": float(audit_result.estimated_savings),
            "coding_errors": audit_result.coding_errors_found,
            "nsa_violations": audit_result.nsa_violations_found,
        }

    except Exception as e:
        logger.error(f"Bill autopsy failed for {bill_id}: {e}")
        # Update bill status
        bill = db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if bill:
            bill.analysis_status = "failed"
            db.commit()
        raise self.retry(exc=e)

    finally:
        db.close()


def _run_ocr(db, bill: UploadedBill, s3_path: Optional[str]) -> dict:
    """Run OCR on the bill file."""
    from app.services.ocr_service import OCRService

    service = OCRService()

    # Determine file path
    file_path = s3_path or bill.file_path

    # Run OCR
    result = service.process_document(file_path)

    return {
        "text": result.get("full_text", ""),
        "confidence": result.get("confidence", 0),
        "metadata": result.get("metadata", {}),
    }


def _parse_bill_line_items(db, bill: UploadedBill) -> list:
    """Parse line items from the bill's raw text."""
    from app.services.bill_parser import BillParser

    parser = BillParser()

    # Parse the raw text
    parsed = parser.parse_bill_text(bill.raw_text or "")

    # Create ExtractedCharge records
    existing_charges = db.query(ExtractedCharge).filter(
        ExtractedCharge.bill_id == bill.id
    ).all()

    # If we already have charges, return them
    if existing_charges:
        return existing_charges

    # Otherwise, create new charges
    charges = []
    for i, item in enumerate(parsed.get("line_items", [])):
        charge = ExtractedCharge(
            bill_id=bill.id,
            line_number=i + 1,
            description=item.get("description", ""),
            procedure_code=item.get("cpt_code", ""),
            code_type=item.get("code_type", "UNKNOWN"),
            quantity=item.get("quantity", 1),
            unit_price=Decimal(str(item.get("unit_price", 0))),
            total_price=Decimal(str(item.get("total_price", 0))),
            service_date=item.get("service_date"),
            raw_text=item.get("raw_text", ""),
        )
        db.add(charge)
        charges.append(charge)

    # Update bill totals if extracted
    if parsed.get("total_billed"):
        bill.total_billed = Decimal(str(parsed["total_billed"]))
    if parsed.get("provider_name"):
        bill.provider_name = parsed["provider_name"]
    if parsed.get("service_date"):
        bill.service_date = parsed["service_date"]

    db.commit()

    return charges


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def process_ocr(self, bill_id: str, file_path: str):
    """
    Process OCR for a bill file independently.

    Used when OCR needs to be run separately from the full autopsy.
    """
    db = SessionLocal()
    try:
        logger.info(f"Processing OCR for bill_id={bill_id}")

        bill = db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        bill.ocr_status = "processing"
        db.commit()

        # Run OCR
        from app.services.ocr_service import OCRService
        service = OCRService()
        result = service.process_document(file_path)

        # Update bill
        bill.raw_text = result.get("full_text", "")
        bill.ocr_confidence = Decimal(str(result.get("confidence", 0)))
        bill.ocr_metadata = result.get("metadata", {})
        bill.ocr_status = "completed"

        db.commit()

        logger.info(f"OCR complete for bill_id={bill_id}")

        return {
            "status": "success",
            "bill_id": str(bill_id),
            "text_length": len(bill.raw_text),
            "confidence": float(bill.ocr_confidence),
        }

    except Exception as e:
        logger.error(f"OCR failed for {bill_id}: {e}")
        bill = db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if bill:
            bill.ocr_status = "failed"
            db.commit()
        raise self.retry(exc=e)

    finally:
        db.close()


@shared_task(bind=True, max_retries=3, default_retry_delay=30)
def send_notification(self, user_id: str, notification_type: str, data: dict):
    """
    Send notification to user (email, push, etc.).

    Args:
        user_id: UUID of the user
        notification_type: Type of notification (analysis_complete, case_update, etc.)
        data: Notification data
    """
    db = SessionLocal()
    try:
        logger.info(f"Sending {notification_type} notification to user {user_id}")

        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            logger.warning(f"User not found: {user_id}")
            return {"status": "skipped", "reason": "user_not_found"}

        # Build email based on notification type
        if notification_type == "analysis_complete":
            subject = "Your Medical Bill Analysis is Ready!"
            body = _build_analysis_complete_email(user, data)
        elif notification_type == "case_update":
            subject = "Update on Your Medical Bill Case"
            body = _build_case_update_email(user, data)
        else:
            logger.warning(f"Unknown notification type: {notification_type}")
            return {"status": "skipped", "reason": "unknown_type"}

        # Send email
        from app.services.email_service import send_email
        send_email(
            to_email=user.email,
            subject=subject,
            body=body,
        )

        logger.info(f"Notification sent to {user.email}")

        return {
            "status": "success",
            "user_id": str(user_id),
            "notification_type": notification_type,
        }

    except Exception as e:
        logger.error(f"Notification failed: {e}")
        raise self.retry(exc=e)

    finally:
        db.close()


def _build_analysis_complete_email(user: User, data: dict) -> str:
    """Build the analysis complete email body."""
    savings = data.get("estimated_savings", 0)
    strategy = data.get("primary_strategy", "settlement").replace("_", " ").title()

    return f"""
Hi {user.name},

Great news! Your medical bill analysis is complete.

Summary:
- Recommended Strategy: {strategy}
- Estimated Savings: ${savings:,.2f}

Log in to your Medical Bill Defender account to see the full analysis,
including dispute letters and negotiation scripts.

[View Your Analysis]

Questions? Reply to this email and our team will help.

Best,
The Medical Bill Defender Team
"""


def _build_case_update_email(user: User, data: dict) -> str:
    """Build the case update email body."""
    return f"""
Hi {user.name},

There's an update on your medical bill case.

{data.get('message', 'Please log in to view the details.')}

[View Your Case]

Best,
The Medical Bill Defender Team
"""


@shared_task
def cleanup_old_tasks():
    """
    Clean up old task status records (older than 30 days).

    Runs weekly via Celery Beat.
    """
    db = SessionLocal()
    try:
        cutoff = datetime.utcnow() - timedelta(days=30)

        deleted = db.query(TaskStatus).filter(
            TaskStatus.created_at < cutoff,
            TaskStatus.status.in_(["completed", "failed"]),
        ).delete(synchronize_session=False)

        db.commit()

        logger.info(f"Cleaned up {deleted} old task records")

        return {"deleted": deleted}

    finally:
        db.close()
