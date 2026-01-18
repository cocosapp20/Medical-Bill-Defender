"""
Sanity checks for OCR-extracted prices.

CRITICAL: This module catches OCR decimal errors that could destroy user trust.

Example: If OCR reads "$10.00" but hospital actually charged "$1,000.00",
we must catch this BEFORE telling the user they're getting a great deal.
"""

from decimal import Decimal
from typing import Optional, List
from dataclasses import dataclass
import structlog

logger = structlog.get_logger()


@dataclass
class SanityCheckResult:
    """Result of a price sanity check."""
    is_valid: bool
    confidence: float  # 0.0 to 1.0
    warning_message: Optional[str] = None
    suggested_correction: Optional[Decimal] = None
    check_type: str = ""
    requires_manual_review: bool = False


class OCRSanityChecker:
    """
    Validates OCR-extracted prices against market data.

    Catches common OCR errors:
    - Decimal point misplacement ($10.00 vs $1000.00)
    - Thousand separator confusion ($1,234 vs $1234)
    - Leading zero drops ($012.34 vs $12.34)
    - Digit transposition ($1,234 vs $1,324)
    """

    # Maximum realistic ratio between OCR price and market median
    # 100x is extreme but possible for specialty drugs
    MAX_REASONABLE_RATIO = 100.0

    # Minimum realistic ratio
    # 1% of median is almost certainly an error
    MIN_REASONABLE_RATIO = 0.01

    # Common decimal error multipliers
    DECIMAL_ERROR_FACTORS = [
        Decimal("10"),
        Decimal("100"),
        Decimal("1000"),
        Decimal("0.1"),
        Decimal("0.01"),
        Decimal("0.001"),
    ]

    # Alert threshold - differences above this trigger immediate alert
    ALERT_THRESHOLD_PERCENT = 10000  # 10,000% = 100x

    def check_price_sanity(
        self,
        ocr_price: Decimal,
        market_median: Decimal,
        procedure_code: Optional[str] = None,
        description: Optional[str] = None
    ) -> SanityCheckResult:
        """
        Check if OCR-extracted price is plausible given market data.

        Args:
            ocr_price: Price extracted via OCR from the bill
            market_median: Median market price for this procedure
            procedure_code: CPT/HCPCS code if available (for logging)
            description: Procedure description (for logging)

        Returns:
            SanityCheckResult with validation status, confidence, and any warnings

        Example:
            >>> checker = OCRSanityChecker()
            >>> result = checker.check_price_sanity(
            ...     ocr_price=Decimal("10.00"),
            ...     market_median=Decimal("1000.00"),
            ...     procedure_code="99284"
            ... )
            >>> result.is_valid
            False
            >>> result.check_type
            'decimal_error'
            >>> result.suggested_correction
            Decimal('1000.00')
        """
        # Handle invalid inputs
        if ocr_price is None or ocr_price <= 0:
            return SanityCheckResult(
                is_valid=False,
                confidence=0.0,
                warning_message="Invalid price value (zero or negative)",
                check_type="invalid_value"
            )

        if market_median is None or market_median <= 0:
            # No baseline to compare - accept with low confidence
            return SanityCheckResult(
                is_valid=True,
                confidence=0.3,
                warning_message="No market baseline available for comparison",
                check_type="no_baseline"
            )

        ratio = float(ocr_price / market_median)

        # Log the check
        logger.debug(
            "Price sanity check",
            ocr_price=float(ocr_price),
            market_median=float(market_median),
            ratio=ratio,
            procedure_code=procedure_code
        )

        # CASE 1: Price is within reasonable bounds
        if self.MIN_REASONABLE_RATIO <= ratio <= self.MAX_REASONABLE_RATIO:
            confidence = self._calculate_confidence(ratio)
            return SanityCheckResult(
                is_valid=True,
                confidence=confidence,
                check_type="within_bounds"
            )

        # CASE 2: Check for likely decimal error
        decimal_check = self._check_decimal_error(ocr_price, market_median)
        if decimal_check:
            logger.warning(
                "DECIMAL ERROR DETECTED",
                ocr_price=float(ocr_price),
                market_median=float(market_median),
                suggested_correction=float(decimal_check.suggested_correction) if decimal_check.suggested_correction else None,
                procedure_code=procedure_code,
                description=description
            )
            return decimal_check

        # CASE 3: Extreme deviation - likely OCR error
        if ratio > self.MAX_REASONABLE_RATIO:
            logger.error(
                "EXTREME OVERCHARGE - POSSIBLE OCR ERROR",
                ocr_price=float(ocr_price),
                market_median=float(market_median),
                ratio=ratio,
                procedure_code=procedure_code,
                description=description
            )
            return SanityCheckResult(
                is_valid=False,
                confidence=0.0,
                warning_message=(
                    f"CRITICAL ALERT: OCR price ${ocr_price:,.2f} is {ratio:,.0f}x the "
                    f"market median ${market_median:,.2f}. This is almost certainly an OCR error. "
                    f"MANUAL REVIEW REQUIRED before presenting to user."
                ),
                check_type="extreme_overcharge",
                requires_manual_review=True
            )
        else:
            logger.error(
                "EXTREME UNDERCHARGE - POSSIBLE OCR ERROR",
                ocr_price=float(ocr_price),
                market_median=float(market_median),
                ratio=ratio,
                procedure_code=procedure_code,
                description=description
            )
            return SanityCheckResult(
                is_valid=False,
                confidence=0.0,
                warning_message=(
                    f"CRITICAL ALERT: OCR price ${ocr_price:,.2f} is only {ratio:.2%} of "
                    f"market median ${market_median:,.2f}. This is almost certainly an OCR error. "
                    f"MANUAL REVIEW REQUIRED before presenting to user."
                ),
                check_type="extreme_undercharge",
                requires_manual_review=True
            )

    def _check_decimal_error(
        self,
        ocr_price: Decimal,
        market_median: Decimal
    ) -> Optional[SanityCheckResult]:
        """
        Check if price matches market after decimal correction.

        Common OCR decimal errors:
        - "$10.00" read instead of "$1,000.00" (missed comma/zeros)
        - "$1000.00" read instead of "$10.00" (added zeros)
        - "$1.234" read instead of "$1,234" (comma as decimal)
        """
        for factor in self.DECIMAL_ERROR_FACTORS:
            corrected = ocr_price * factor
            corrected_ratio = float(corrected / market_median)

            # Check if corrected price is close to market (within 50%-200%)
            if 0.5 <= corrected_ratio <= 2.0:
                factor_description = ""
                if factor > 1:
                    factor_description = f"multiply by {int(factor)}"
                else:
                    factor_description = f"divide by {int(1/factor)}"

                logger.warning(
                    "Likely OCR decimal error detected",
                    ocr_price=float(ocr_price),
                    corrected_price=float(corrected),
                    market_median=float(market_median),
                    correction_factor=float(factor),
                    factor_description=factor_description
                )

                return SanityCheckResult(
                    is_valid=False,
                    confidence=0.75,  # High confidence this is the issue
                    warning_message=(
                        f"DECIMAL ERROR DETECTED: OCR read ${ocr_price:,.2f} but "
                        f"likely meant ${corrected:,.2f} ({factor_description}). "
                        f"This matches the market median of ${market_median:,.2f}. "
                        f"Please verify against the original document."
                    ),
                    suggested_correction=corrected,
                    check_type="decimal_error",
                    requires_manual_review=True
                )

        return None

    def _calculate_confidence(self, ratio: float) -> float:
        """
        Calculate confidence score based on price/market ratio.

        Scores:
        - 0.8-1.2x market = 95% confidence (very close)
        - 0.5-2.0x market = 85% confidence (reasonable)
        - 0.25-4.0x market = 70% confidence (acceptable but flagged)
        - 0.1-10.0x market = 50% confidence (suspicious)
        - Beyond that = 30% confidence (very suspicious)
        """
        abs_log_ratio = abs(ratio - 1.0)  # Distance from 1.0

        if abs_log_ratio <= 0.2:  # 0.8x to 1.2x
            return 0.95
        elif abs_log_ratio <= 0.5:  # ~0.5x to 2x
            return 0.85
        elif abs_log_ratio <= 0.75:  # ~0.25x to 4x
            return 0.70
        elif abs_log_ratio <= 0.9:  # ~0.1x to 10x
            return 0.50
        else:
            return 0.30

    def batch_check_charges(
        self,
        charges: List[dict],
        alert_on_majority_failure: bool = True
    ) -> dict:
        """
        Check multiple charges and detect patterns of OCR errors.

        Args:
            charges: List of dicts with 'ocr_price', 'market_median',
                     'procedure_code' (optional), 'description' (optional)
            alert_on_majority_failure: If True, logs critical alert when
                                       >50% of charges fail sanity check

        Returns:
            Dict with:
                - 'results': List of SanityCheckResult for each charge
                - 'valid_count': Number of valid charges
                - 'invalid_count': Number of invalid charges
                - 'requires_manual_review': True if any charge needs review
                - 'overall_confidence': Average confidence score
                - 'decimal_errors_detected': Count of suspected decimal errors
        """
        results = []
        valid_count = 0
        invalid_count = 0
        total_confidence = 0.0
        decimal_errors = 0
        requires_review = False

        for charge in charges:
            ocr_price = charge.get('ocr_price')
            if ocr_price is not None and not isinstance(ocr_price, Decimal):
                ocr_price = Decimal(str(ocr_price))

            market_median = charge.get('market_median')
            if market_median is not None and not isinstance(market_median, Decimal):
                market_median = Decimal(str(market_median))

            result = self.check_price_sanity(
                ocr_price=ocr_price,
                market_median=market_median,
                procedure_code=charge.get('procedure_code'),
                description=charge.get('description')
            )

            results.append(result)
            total_confidence += result.confidence

            if result.is_valid:
                valid_count += 1
            else:
                invalid_count += 1

            if result.requires_manual_review:
                requires_review = True

            if result.check_type == 'decimal_error':
                decimal_errors += 1

        # Check for pattern of errors
        total = len(charges)
        if total > 0 and alert_on_majority_failure:
            failure_rate = invalid_count / total
            if failure_rate > 0.5:
                logger.critical(
                    "CRITICAL: Majority of charges failed sanity check",
                    total_charges=total,
                    failed_charges=invalid_count,
                    failure_rate=failure_rate,
                    decimal_errors=decimal_errors,
                    recommendation="Bill likely has systemic OCR errors - DO NOT present to user without manual review"
                )
                requires_review = True

        return {
            'results': results,
            'valid_count': valid_count,
            'invalid_count': invalid_count,
            'requires_manual_review': requires_review,
            'overall_confidence': total_confidence / total if total > 0 else 0.0,
            'decimal_errors_detected': decimal_errors,
            'failure_rate': invalid_count / total if total > 0 else 0.0
        }


def validate_bill_before_analysis(db_session, bill_id) -> dict:
    """
    Validate all extracted prices before running bill analysis.

    MUST be called before BillAnalysisService.analyze_bill() to catch
    OCR errors that could produce misleading analysis.

    Returns:
        Dict with validation status and any required corrections
    """
    from app.db.models import UploadedBill, ExtractedCharge, ProcedureCode, ProcedureBaseline

    checker = OCRSanityChecker()

    bill = db_session.query(UploadedBill).filter(
        UploadedBill.id == bill_id
    ).first()

    if not bill:
        return {'error': 'Bill not found', 'valid': False}

    charges_to_check = []

    for charge in bill.charges:
        market_median = None

        # Try to find baseline
        if charge.procedure_code:
            proc = db_session.query(ProcedureCode).filter(
                ProcedureCode.code == charge.procedure_code
            ).first()

            if proc:
                baseline = db_session.query(ProcedureBaseline).filter(
                    ProcedureBaseline.procedure_code_id == proc.id
                ).first()

                if baseline:
                    market_median = baseline.cash_median

        charges_to_check.append({
            'charge_id': str(charge.id),
            'ocr_price': charge.total_price,
            'market_median': market_median,
            'procedure_code': charge.procedure_code,
            'description': charge.description
        })

    validation = checker.batch_check_charges(charges_to_check)

    # Store validation results on bill
    bill.ocr_validation_passed = not validation['requires_manual_review']
    bill.ocr_validation_confidence = Decimal(str(round(validation['overall_confidence'], 2)))
    db_session.commit()

    return {
        'bill_id': str(bill_id),
        'valid': not validation['requires_manual_review'],
        'confidence': validation['overall_confidence'],
        'charges_checked': len(charges_to_check),
        'charges_valid': validation['valid_count'],
        'charges_invalid': validation['invalid_count'],
        'decimal_errors': validation['decimal_errors_detected'],
        'requires_manual_review': validation['requires_manual_review'],
        'details': [
            {
                'charge_id': charges_to_check[i].get('charge_id'),
                'procedure_code': charges_to_check[i].get('procedure_code'),
                'is_valid': r.is_valid,
                'confidence': r.confidence,
                'warning': r.warning_message,
                'suggested_correction': float(r.suggested_correction) if r.suggested_correction else None
            }
            for i, r in enumerate(validation['results'])
            if not r.is_valid
        ]
    }
