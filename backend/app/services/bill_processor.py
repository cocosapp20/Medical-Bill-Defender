"""Bill processor service for OCR extraction and parsing."""

from datetime import datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

import structlog
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import UploadedBill, ExtractedCharge, BillAnalysis
from app.services.ocr import OCRService, OCRResult
from app.services.bill_parser import BillParser, ParsedBillData
from app.services.hospital_matching import HospitalMatchingService

logger = structlog.get_logger()
settings = get_settings()

# Import analysis service lazily to avoid circular imports
_analysis_service_class = None

def _get_analysis_service_class():
    global _analysis_service_class
    if _analysis_service_class is None:
        from app.services.bill_analysis import BillAnalysisService
        _analysis_service_class = BillAnalysisService
    return _analysis_service_class


class BillProcessorService:
    """Service for processing uploaded bills through OCR and parsing."""

    def __init__(self, db: Session):
        self.db = db
        self.ocr_service = OCRService()
        self.bill_parser = BillParser()
        self.hospital_matcher = HospitalMatchingService(db)

    async def process_bill(self, bill_id: UUID, run_analysis: bool = True) -> UploadedBill:
        """
        Process an uploaded bill through OCR, parsing, and optionally analysis.

        Args:
            bill_id: The ID of the bill to process
            run_analysis: Whether to run analysis after OCR (default True)

        Returns:
            Updated UploadedBill with extracted data

        Raises:
            ValueError: If bill not found
        """
        # Get the bill
        bill = self.db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        logger.info("Starting bill processing", bill_id=str(bill_id), file_path=bill.file_path)

        try:
            # Update status to processing
            bill.ocr_status = "processing"
            self.db.commit()

            # Run OCR
            ocr_result = await self._run_ocr(bill)

            # Update bill with OCR results
            bill.raw_text = ocr_result.raw_text
            bill.ocr_confidence = Decimal(str(ocr_result.confidence))
            bill.ocr_metadata = ocr_result.metadata
            bill.ocr_status = "completed"
            self.db.commit()

            logger.info(
                "OCR completed",
                bill_id=str(bill_id),
                text_length=len(ocr_result.raw_text),
                confidence=ocr_result.confidence,
            )

            # Parse the extracted text
            parsed_data = self._parse_bill(ocr_result.raw_text)

            # Update bill with parsed data
            self._update_bill_from_parsed_data(bill, parsed_data)

            # Create extracted charges
            self._create_charges(bill, parsed_data)

            # Try to match provider to a hospital in our database
            self._match_hospital(bill)

            logger.info(
                "Bill OCR and parsing completed",
                bill_id=str(bill_id),
                provider=bill.provider_name,
                hospital_matched=bill.hospital_id is not None,
                charges_count=len(parsed_data.charges),
                total_billed=str(bill.total_billed) if bill.total_billed else None,
            )

            # Run analysis if requested
            if run_analysis:
                await self._run_analysis(bill)

            return bill

        except Exception as e:
            logger.error("Bill processing failed", bill_id=str(bill_id), error=str(e))
            bill.ocr_status = "failed"
            bill.ocr_metadata = {"error": str(e)}
            self.db.commit()
            raise

    async def _run_ocr(self, bill: UploadedBill) -> OCRResult:
        """Run OCR on the bill file."""
        try:
            result = await self.ocr_service.extract_text(bill.file_path)
            return result
        except FileNotFoundError:
            raise ValueError(f"Bill file not found: {bill.file_path}")
        except Exception as e:
            raise ValueError(f"OCR failed: {str(e)}")

    async def _run_analysis(self, bill: UploadedBill) -> None:
        """Run analysis on the bill after OCR is complete."""
        try:
            bill.analysis_status = "processing"
            self.db.commit()

            AnalysisService = _get_analysis_service_class()
            analysis_service = AnalysisService(self.db)
            analysis_service.analyze_bill(bill.id)

            logger.info("Bill analysis completed", bill_id=str(bill.id))

        except Exception as e:
            logger.error("Bill analysis failed", bill_id=str(bill.id), error=str(e))
            bill.analysis_status = "failed"
            self.db.commit()

    def _parse_bill(self, raw_text: str) -> ParsedBillData:
        """Parse the raw OCR text into structured data."""
        return self.bill_parser.parse(raw_text)

    def _update_bill_from_parsed_data(self, bill: UploadedBill, parsed: ParsedBillData) -> None:
        """Update bill record with parsed data."""
        # Provider info
        if parsed.provider_name:
            bill.provider_name = parsed.provider_name[:255]
        if parsed.provider_address:
            bill.provider_address = parsed.provider_address

        # Dates
        if parsed.service_date:
            bill.service_date = parsed.service_date
        if parsed.statement_date:
            bill.statement_date = parsed.statement_date

        # Account info
        if parsed.account_number:
            bill.account_number = parsed.account_number[:100]

        # Financial summary
        if parsed.total_billed:
            bill.total_billed = parsed.total_billed
        if parsed.insurance_paid:
            bill.insurance_paid = parsed.insurance_paid
        if parsed.patient_responsibility:
            bill.patient_responsibility = parsed.patient_responsibility

        # Update OCR confidence based on parsing confidence
        if bill.ocr_confidence:
            combined_confidence = (float(bill.ocr_confidence) + parsed.parse_confidence) / 2
            bill.ocr_confidence = Decimal(str(round(combined_confidence, 2)))

        self.db.commit()

    def _create_charges(self, bill: UploadedBill, parsed: ParsedBillData) -> None:
        """Create ExtractedCharge records from parsed data."""
        # Remove existing charges
        self.db.query(ExtractedCharge).filter(ExtractedCharge.bill_id == bill.id).delete()

        # Create new charges
        for parsed_charge in parsed.charges:
            charge = ExtractedCharge(
                bill_id=bill.id,
                line_number=parsed_charge.line_number,
                description=parsed_charge.description[:1000] if parsed_charge.description else None,
                service_date=parsed_charge.service_date or bill.service_date,
                procedure_code=parsed_charge.procedure_code,
                code_type=parsed_charge.code_type,
                revenue_code=parsed_charge.revenue_code,
                quantity=parsed_charge.quantity,
                unit_price=parsed_charge.unit_price,
                total_price=parsed_charge.total_price,
                raw_text=parsed_charge.raw_text[:2000] if parsed_charge.raw_text else None,
                extraction_confidence=Decimal(str(parsed_charge.confidence)),
            )
            self.db.add(charge)

        self.db.commit()

    async def reprocess_bill(self, bill_id: UUID) -> UploadedBill:
        """
        Reprocess a bill that has already been processed.

        Args:
            bill_id: The ID of the bill to reprocess

        Returns:
            Updated UploadedBill
        """
        # Get the bill
        bill = self.db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        # Reset statuses
        bill.ocr_status = "pending"
        bill.analysis_status = "pending"
        self.db.commit()

        # Process again
        return await self.process_bill(bill_id)

    def get_processing_status(self, bill_id: UUID) -> dict:
        """Get the current processing status of a bill."""
        bill = self.db.query(UploadedBill).filter(UploadedBill.id == bill_id).first()
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        return {
            "bill_id": str(bill.id),
            "upload_status": bill.upload_status,
            "ocr_status": bill.ocr_status,
            "analysis_status": bill.analysis_status,
            "ocr_confidence": float(bill.ocr_confidence) if bill.ocr_confidence else None,
            "has_raw_text": bool(bill.raw_text),
            "charges_count": len(bill.charges),
            "hospital_matched": bill.hospital_id is not None,
        }

    def _match_hospital(self, bill: UploadedBill) -> None:
        """
        Try to match the extracted provider name to a hospital in our database.

        Uses fuzzy matching to find the best match, considering:
        - Provider name from the bill
        - Provider address (to help with state/city filtering)
        """
        if not bill.provider_name:
            logger.debug("No provider name to match", bill_id=str(bill.id))
            return

        # Try to extract state/city from provider address for better matching
        state = None
        city = None
        if bill.provider_address:
            state = self._extract_state_from_address(bill.provider_address)
            city = self._extract_city_from_address(bill.provider_address)

        # Attempt to match
        match = self.hospital_matcher.match_provider_name(
            provider_name=bill.provider_name,
            state=state,
            city=city,
        )

        if match:
            from uuid import UUID as UUIDType
            bill.hospital_id = UUIDType(match.hospital_id)
            bill.hospital_match_score = Decimal(str(round(match.match_score, 2)))
            bill.hospital_match_type = match.match_type
            self.db.commit()

            logger.info(
                "Hospital matched successfully",
                bill_id=str(bill.id),
                provider_name=bill.provider_name,
                matched_hospital=match.name,
                match_score=match.match_score,
                match_type=match.match_type,
            )
        else:
            logger.info(
                "No hospital match found",
                bill_id=str(bill.id),
                provider_name=bill.provider_name,
            )

    def _extract_state_from_address(self, address: str) -> Optional[str]:
        """Extract 2-letter state code from address."""
        import re

        # Look for common state patterns
        # "City, ST 12345" or "City, State 12345"
        patterns = [
            r',\s*([A-Z]{2})\s*\d{5}',  # City, ST 12345
            r'\b([A-Z]{2})\s*\d{5}\b',  # ST 12345 anywhere
        ]

        for pattern in patterns:
            match = re.search(pattern, address.upper())
            if match:
                state = match.group(1)
                # Validate it's a real state code
                valid_states = {
                    'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
                    'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
                    'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
                    'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
                    'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
                    'DC', 'PR', 'VI', 'GU',
                }
                if state in valid_states:
                    return state

        return None

    def _extract_city_from_address(self, address: str) -> Optional[str]:
        """Extract city from address (best effort)."""
        import re

        # Look for "City, ST" pattern
        match = re.search(r'([A-Za-z\s]+),\s*[A-Z]{2}\s*\d{5}', address)
        if match:
            city = match.group(1).strip()
            # Clean up common address prefixes
            city = re.sub(r'^(suite|ste|apt|unit|bldg|floor)\s*\d*\s*', '', city, flags=re.IGNORECASE)
            if len(city) >= 3:
                return city

        return None
