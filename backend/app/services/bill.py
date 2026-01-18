"""Bill service for handling bill uploads and management."""

import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional
from uuid import UUID

import structlog
from fastapi import UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import UploadedBill, ExtractedCharge, BillAnalysis, DisputeLetter, User

logger = structlog.get_logger()
settings = get_settings()

# Allowed file types
ALLOWED_EXTENSIONS = {"pdf", "jpg", "jpeg", "png"}
ALLOWED_CONTENT_TYPES = {
    "application/pdf": "pdf",
    "image/jpeg": "jpg",
    "image/png": "png",
}


class BillService:
    """Service for bill upload and management operations."""

    def __init__(self, db: Session):
        self.db = db

    async def upload_bill(self, user: User, file: UploadFile) -> UploadedBill:
        """
        Upload and store a bill file.

        Args:
            user: The authenticated user uploading the bill
            file: The uploaded file

        Returns:
            The created UploadedBill record

        Raises:
            ValueError: If the file type is not allowed or file is too large
        """
        # Validate file type
        file_type = self._validate_file_type(file)

        # Read file content to get size
        content = await file.read()
        file_size = len(content)

        # Validate file size
        max_size_bytes = settings.max_upload_size_mb * 1024 * 1024
        if file_size > max_size_bytes:
            raise ValueError(f"File size exceeds maximum allowed ({settings.max_upload_size_mb}MB)")

        # Generate unique filename and path
        file_id = uuid.uuid4()
        safe_filename = self._sanitize_filename(file.filename or "upload")
        stored_filename = f"{file_id}_{safe_filename}"

        # Create user-specific upload directory
        user_upload_dir = Path(settings.upload_dir) / str(user.id)
        user_upload_dir.mkdir(parents=True, exist_ok=True)

        file_path = user_upload_dir / stored_filename

        # Write file to disk
        try:
            with open(file_path, "wb") as f:
                f.write(content)
        except IOError as e:
            logger.error("file_write_failed", error=str(e), user_id=str(user.id))
            raise ValueError("Failed to save file")

        # Create database record
        bill = UploadedBill(
            id=file_id,
            user_id=user.id,
            filename=file.filename or "upload",
            file_path=str(file_path),
            file_type=file_type,
            file_size_bytes=file_size,
            upload_status="completed",
            ocr_status="pending",
            analysis_status="pending",
        )

        self.db.add(bill)
        self.db.commit()
        self.db.refresh(bill)

        logger.info(
            "bill_uploaded",
            bill_id=str(bill.id),
            user_id=str(user.id),
            filename=file.filename,
            file_type=file_type,
            file_size=file_size,
        )

        return bill

    def get_bill(self, bill_id: UUID, user_id: UUID) -> Optional[UploadedBill]:
        """Get a bill by ID, ensuring it belongs to the user."""
        return (
            self.db.query(UploadedBill)
            .filter(UploadedBill.id == bill_id, UploadedBill.user_id == user_id)
            .first()
        )

    def get_user_bills(
        self,
        user_id: UUID,
        page: int = 1,
        page_size: int = 20,
        status: Optional[str] = None,
    ) -> tuple[list[UploadedBill], int]:
        """
        Get paginated list of bills for a user.

        Args:
            user_id: The user's ID
            page: Page number (1-indexed)
            page_size: Number of items per page
            status: Optional filter by upload_status

        Returns:
            Tuple of (bills list, total count)
        """
        query = self.db.query(UploadedBill).filter(UploadedBill.user_id == user_id)

        if status:
            query = query.filter(UploadedBill.upload_status == status)

        # Get total count
        total = query.count()

        # Get paginated results
        bills = (
            query.order_by(UploadedBill.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )

        return bills, total

    def delete_bill(self, bill_id: UUID, user_id: UUID) -> bool:
        """
        Delete a bill and its associated file.

        Args:
            bill_id: The bill's ID
            user_id: The user's ID (for ownership verification)

        Returns:
            True if deleted, False if not found
        """
        bill = self.get_bill(bill_id, user_id)
        if not bill:
            return False

        # Delete the physical file
        try:
            if os.path.exists(bill.file_path):
                os.remove(bill.file_path)
        except IOError as e:
            logger.warning("file_delete_failed", error=str(e), bill_id=str(bill_id))

        # Delete from database (cascades to charges, analysis, letters)
        self.db.delete(bill)
        self.db.commit()

        logger.info("bill_deleted", bill_id=str(bill_id), user_id=str(user_id))
        return True

    def get_user_stats(self, user_id: UUID) -> dict:
        """Get statistics for a user's bills."""
        bills_count = (
            self.db.query(func.count(UploadedBill.id))
            .filter(UploadedBill.user_id == user_id)
            .scalar()
        )

        analyzed_count = (
            self.db.query(func.count(UploadedBill.id))
            .filter(
                UploadedBill.user_id == user_id,
                UploadedBill.analysis_status == "completed",
            )
            .scalar()
        )

        # Get total potential savings from all analyzed bills
        total_savings = (
            self.db.query(func.sum(BillAnalysis.potential_savings_high))
            .join(UploadedBill)
            .filter(UploadedBill.user_id == user_id)
            .scalar()
        ) or 0

        # Get total issues found
        total_issues = (
            self.db.query(func.sum(BillAnalysis.flagged_line_items))
            .join(UploadedBill)
            .filter(UploadedBill.user_id == user_id)
            .scalar()
        ) or 0

        # Get dispute letter count
        disputes_count = (
            self.db.query(func.count(DisputeLetter.id))
            .join(UploadedBill)
            .filter(UploadedBill.user_id == user_id)
            .scalar()
        )

        return {
            "bills_analyzed": bills_count,
            "completed_analyses": analyzed_count,
            "total_potential_savings": float(total_savings),
            "total_issues_found": total_issues,
            "disputes_sent": disputes_count,
        }

    def _validate_file_type(self, file: UploadFile) -> str:
        """
        Validate file type by extension and content type.

        Returns:
            The normalized file extension (pdf, jpg, png)

        Raises:
            ValueError: If file type is not allowed
        """
        # Check content type
        content_type = file.content_type or ""
        if content_type in ALLOWED_CONTENT_TYPES:
            return ALLOWED_CONTENT_TYPES[content_type]

        # Fall back to extension check
        if file.filename:
            ext = file.filename.rsplit(".", 1)[-1].lower()
            if ext in ALLOWED_EXTENSIONS:
                # Normalize jpeg to jpg
                return "jpg" if ext == "jpeg" else ext

        raise ValueError(
            f"Invalid file type. Allowed types: PDF, JPG, PNG"
        )

    def _sanitize_filename(self, filename: str) -> str:
        """Sanitize a filename to be safe for filesystem storage."""
        # Remove path components
        filename = os.path.basename(filename)

        # Replace problematic characters
        safe_chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-_"
        sanitized = "".join(c if c in safe_chars else "_" for c in filename)

        # Ensure it's not empty and has reasonable length
        if not sanitized or sanitized.startswith("."):
            sanitized = "upload"

        return sanitized[:100]  # Limit length
