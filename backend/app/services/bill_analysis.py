"""Bill analysis service for comparing charges against market rates."""

from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Optional, Tuple
from uuid import UUID

import structlog
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import (
    UploadedBill,
    ExtractedCharge,
    BillAnalysis,
    ProcedureCode,
    ProcedureBaseline,
    CashPrice,
    NegotiatedRate,
)
from app.services.ocr_sanity_check import OCRSanityChecker, SanityCheckResult

logger = structlog.get_logger()
settings = get_settings()

# Initialize the sanity checker as a module-level singleton
_ocr_sanity_checker = OCRSanityChecker()


@dataclass
class ChargeFinding:
    """A finding about a specific charge."""

    charge_id: str
    finding_type: str  # overcharge, duplicate, unbundling, upcoding, balance_billing
    severity: str  # info, warning, critical
    title: str
    description: str
    potential_savings: Optional[Decimal] = None
    market_rate: Optional[Decimal] = None
    your_rate: Optional[Decimal] = None
    percentile: Optional[int] = None


@dataclass
class BillFinding:
    """A finding about the overall bill."""

    finding_type: str
    severity: str
    title: str
    description: str
    affected_charges: list[str] = field(default_factory=list)
    potential_savings: Optional[Decimal] = None


@dataclass
class Recommendation:
    """A recommendation for the user."""

    priority: int  # 1 = highest
    action: str
    description: str
    difficulty: str  # easy, medium, hard
    potential_savings: Optional[Decimal] = None


@dataclass
class AnalysisResult:
    """Complete analysis result for a bill."""

    bill_id: str
    total_charges: Decimal
    total_line_items: int
    flagged_line_items: int
    total_flagged_amount: Decimal
    potential_savings_low: Decimal
    potential_savings_high: Decimal
    overall_risk_score: float  # 0-10
    risk_tier: str  # low, medium, high
    charge_findings: list[ChargeFinding] = field(default_factory=list)
    bill_findings: list[BillFinding] = field(default_factory=list)
    recommendations: list[Recommendation] = field(default_factory=list)


class BillAnalysisService:
    """Service for analyzing medical bills against market rates."""

    # Thresholds for flagging
    OVERCHARGE_THRESHOLD = 1.5  # Flag if > 150% of median
    SEVERE_OVERCHARGE_THRESHOLD = 2.0  # Critical if > 200% of median
    DUPLICATE_SIMILARITY_THRESHOLD = 0.9

    # OCR sanity check thresholds
    OCR_ERROR_THRESHOLD = 0.5  # If >50% charges fail sanity, flag whole bill
    OCR_CONFIDENCE_MIN = 0.7  # Minimum confidence to proceed without warning

    def __init__(self, db: Session):
        self.db = db
        self.sanity_checker = _ocr_sanity_checker

    def analyze_bill(self, bill_id: UUID) -> BillAnalysis:
        """
        Perform full analysis on a bill.

        Args:
            bill_id: The ID of the bill to analyze

        Returns:
            BillAnalysis record with findings and recommendations
        """
        # Get the bill with charges
        bill = (
            self.db.query(UploadedBill)
            .filter(UploadedBill.id == bill_id)
            .first()
        )
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        logger.info("Starting bill analysis", bill_id=str(bill_id), charges_count=len(bill.charges))

        # Update status
        bill.analysis_status = "processing"
        self.db.commit()

        try:
            # STEP 1: Run OCR sanity validation BEFORE price analysis
            ocr_validation = self._validate_ocr_prices(bill)

            # Analyze each charge
            charge_findings = []
            total_flagged_amount = Decimal("0")
            potential_savings_low = Decimal("0")
            potential_savings_high = Decimal("0")
            flagged_count = 0

            for charge in bill.charges:
                # Get sanity check result for this charge
                sanity_result = ocr_validation.get("charge_results", {}).get(str(charge.id))

                findings = self._analyze_charge(charge, sanity_result)
                charge_findings.extend(findings)

                if findings:
                    flagged_count += 1
                    charge.is_flagged = True
                    charge.flag_reason = findings[0].title
                    charge.flag_severity = findings[0].severity

                    if charge.total_price:
                        total_flagged_amount += charge.total_price

                    for finding in findings:
                        if finding.potential_savings:
                            # Use conservative estimate for low, finding amount for high
                            potential_savings_low += finding.potential_savings * Decimal("0.5")
                            potential_savings_high += finding.potential_savings

            # Analyze bill-level issues (include OCR validation for quality warning)
            bill_findings = self._analyze_bill_level(bill, charge_findings, ocr_validation)

            # Calculate risk score
            risk_score = self._calculate_risk_score(
                bill, charge_findings, bill_findings, flagged_count
            )
            risk_tier = self._get_risk_tier(risk_score)

            # Generate recommendations
            recommendations = self._generate_recommendations(
                bill, charge_findings, bill_findings, potential_savings_high
            )

            # Calculate totals
            total_charges = sum(
                c.total_price for c in bill.charges if c.total_price
            ) or Decimal("0")

            # Create or update analysis record
            analysis = bill.analysis
            if not analysis:
                analysis = BillAnalysis(bill_id=bill.id)
                self.db.add(analysis)

            analysis.total_charges = total_charges
            analysis.total_line_items = len(bill.charges)
            analysis.flagged_line_items = flagged_count
            analysis.total_flagged_amount = total_flagged_amount
            analysis.potential_savings_low = potential_savings_low
            analysis.potential_savings_high = potential_savings_high
            analysis.overall_risk_score = Decimal(str(round(risk_score, 2)))
            analysis.risk_tier = risk_tier
            analysis.findings = [
                {
                    "type": f.finding_type,
                    "severity": f.severity,
                    "title": f.title,
                    "description": f.description,
                    "charge_id": f.charge_id if isinstance(f, ChargeFinding) else None,
                    "affected_charges": f.affected_charges if isinstance(f, BillFinding) else None,
                    "potential_savings": float(f.potential_savings) if f.potential_savings else None,
                }
                for f in charge_findings + bill_findings
            ]
            analysis.recommendations = [
                {
                    "priority": r.priority,
                    "action": r.action,
                    "description": r.description,
                    "potential_savings": float(r.potential_savings) if r.potential_savings else None,
                    "difficulty": r.difficulty,
                }
                for r in recommendations
            ]

            # Update bill status
            bill.analysis_status = "completed"
            self.db.commit()

            logger.info(
                "Bill analysis completed",
                bill_id=str(bill_id),
                risk_score=risk_score,
                risk_tier=risk_tier,
                flagged_items=flagged_count,
                potential_savings=str(potential_savings_high),
            )

            return analysis

        except Exception as e:
            logger.error("Bill analysis failed", bill_id=str(bill_id), error=str(e))
            bill.analysis_status = "failed"
            self.db.commit()
            raise

    def _validate_ocr_prices(self, bill: UploadedBill) -> dict:
        """
        Pre-validate all OCR-extracted prices against market baselines.

        This MUST run before price analysis to catch OCR errors that could
        produce misleading savings calculations.

        Args:
            bill: The bill with extracted charges

        Returns:
            Dict with:
                - charge_results: Dict mapping charge_id to SanityCheckResult
                - valid_count: Number of charges that passed sanity check
                - invalid_count: Number of charges that failed
                - overall_confidence: Average confidence score
                - requires_review: True if too many charges failed
        """
        charge_results = {}
        valid_count = 0
        invalid_count = 0
        total_confidence = 0.0
        charges_with_baseline = 0

        for charge in bill.charges:
            if not charge.total_price:
                continue

            # Try to get market baseline for this charge
            market_median = None
            procedure = None

            if charge.procedure_code:
                procedure = (
                    self.db.query(ProcedureCode)
                    .filter(ProcedureCode.code == charge.procedure_code)
                    .first()
                )

                if procedure:
                    baseline = (
                        self.db.query(ProcedureBaseline)
                        .filter(ProcedureBaseline.procedure_code_id == procedure.id)
                        .first()
                    )
                    if baseline:
                        market_median = baseline.cash_median

            # If no procedure match, try description matching
            if not market_median and charge.description:
                baseline = self._find_similar_baseline(charge.description)
                if baseline:
                    market_median = baseline.cash_median

            # Run sanity check if we have a baseline
            if market_median:
                charges_with_baseline += 1
                result = self.sanity_checker.check_price_sanity(
                    ocr_price=charge.total_price,
                    market_median=market_median,
                    procedure_code=charge.procedure_code,
                    description=charge.description
                )
                charge_results[str(charge.id)] = result
                total_confidence += result.confidence

                if result.is_valid:
                    valid_count += 1
                else:
                    invalid_count += 1

                    logger.warning(
                        "OCR sanity check failed",
                        charge_id=str(charge.id),
                        ocr_price=float(charge.total_price),
                        market_median=float(market_median),
                        check_type=result.check_type,
                        procedure_code=charge.procedure_code
                    )

        # Calculate overall stats
        requires_review = False
        overall_confidence = 0.0

        if charges_with_baseline > 0:
            failure_rate = invalid_count / charges_with_baseline
            overall_confidence = total_confidence / charges_with_baseline

            if failure_rate > self.OCR_ERROR_THRESHOLD:
                logger.critical(
                    "CRITICAL: High OCR error rate detected",
                    bill_id=str(bill.id),
                    charges_checked=charges_with_baseline,
                    failed_count=invalid_count,
                    failure_rate=failure_rate,
                    recommendation="Bill requires manual review before analysis"
                )
                requires_review = True

        logger.info(
            "OCR validation complete",
            bill_id=str(bill.id),
            charges_with_baseline=charges_with_baseline,
            valid_count=valid_count,
            invalid_count=invalid_count,
            overall_confidence=overall_confidence,
            requires_review=requires_review
        )

        return {
            "charge_results": charge_results,
            "valid_count": valid_count,
            "invalid_count": invalid_count,
            "charges_checked": charges_with_baseline,
            "overall_confidence": overall_confidence,
            "requires_review": requires_review
        }

    def _analyze_charge(
        self,
        charge: ExtractedCharge,
        sanity_result: Optional[SanityCheckResult] = None
    ) -> list[ChargeFinding]:
        """
        Analyze a single charge for issues.

        Args:
            charge: The charge to analyze
            sanity_result: Optional pre-computed sanity check result

        Returns:
            List of findings for this charge
        """
        findings = []

        if not charge.total_price:
            return findings

        # Try to match procedure code
        procedure = None
        baseline = None

        if charge.procedure_code:
            procedure = (
                self.db.query(ProcedureCode)
                .filter(ProcedureCode.code == charge.procedure_code)
                .first()
            )

            if procedure:
                charge.matched_procedure_id = procedure.id

                # Get baseline prices
                baseline = (
                    self.db.query(ProcedureBaseline)
                    .filter(ProcedureBaseline.procedure_code_id == procedure.id)
                    .first()
                )

        # If no procedure match, try to find similar procedures by description
        if not baseline and charge.description:
            baseline = self._find_similar_baseline(charge.description)

        # CRITICAL: Run OCR sanity check BEFORE price comparison
        if baseline and baseline.cash_median:
            # Use pre-computed result or compute now
            if sanity_result is None:
                sanity_result = self.sanity_checker.check_price_sanity(
                    ocr_price=charge.total_price,
                    market_median=baseline.cash_median,
                    procedure_code=charge.procedure_code,
                    description=charge.description
                )

            # Handle OCR errors - DO NOT proceed with normal analysis
            if not sanity_result.is_valid:
                if sanity_result.check_type == "decimal_error":
                    # Likely decimal error (e.g., $10 vs $1000)
                    findings.append(ChargeFinding(
                        charge_id=str(charge.id),
                        finding_type="ocr_error",
                        severity="critical",
                        title="Possible OCR reading error",
                        description=(
                            f"The extracted price ${charge.total_price:,.2f} appears incorrect. "
                            f"{sanity_result.warning_message} "
                            f"Please verify this amount on your original bill."
                        ),
                        market_rate=baseline.cash_median,
                        your_rate=charge.total_price,
                    ))
                    # Mark for manual review - don't calculate savings on bad data
                    charge.is_flagged = True
                    charge.flag_reason = "Possible OCR error - verify original"
                    charge.flag_severity = "critical"
                    return findings

                elif sanity_result.check_type in ["extreme_overcharge", "extreme_undercharge"]:
                    # Extreme deviation - needs manual review
                    findings.append(ChargeFinding(
                        charge_id=str(charge.id),
                        finding_type="ocr_error",
                        severity="critical",
                        title="Price requires verification",
                        description=(
                            f"The extracted price ${charge.total_price:,.2f} is unusually "
                            f"{'high' if sanity_result.check_type == 'extreme_overcharge' else 'low'} "
                            f"compared to market rates (${baseline.cash_median:,.2f}). "
                            f"Please verify this amount on your original bill before proceeding."
                        ),
                        market_rate=baseline.cash_median,
                        your_rate=charge.total_price,
                    ))
                    charge.is_flagged = True
                    charge.flag_reason = "Unusual price - verify original"
                    charge.flag_severity = "critical"
                    return findings

            # Sanity check passed - proceed with normal analysis
            self._update_charge_with_baseline(charge, baseline)
            finding = self._check_overcharge(charge, baseline)
            if finding:
                findings.append(finding)

        elif baseline:
            # Have baseline but no median - still update charge
            self._update_charge_with_baseline(charge, baseline)
            finding = self._check_overcharge(charge, baseline)
            if finding:
                findings.append(finding)

        return findings

    def _update_charge_with_baseline(
        self, charge: ExtractedCharge, baseline: ProcedureBaseline
    ) -> None:
        """Update charge with market baseline data."""
        charge.market_cash_median = baseline.cash_median
        charge.market_cash_p25 = baseline.cash_p25
        charge.market_cash_p75 = baseline.cash_p75
        charge.market_negotiated_median = baseline.negotiated_median

        # Calculate percentile
        if baseline.cash_median and charge.total_price:
            ratio = float(charge.total_price / baseline.cash_median)
            if ratio <= 0.5:
                charge.price_percentile = 10
            elif ratio <= 0.75:
                charge.price_percentile = 25
            elif ratio <= 1.0:
                charge.price_percentile = 50
            elif ratio <= 1.25:
                charge.price_percentile = 75
            elif ratio <= 1.5:
                charge.price_percentile = 85
            elif ratio <= 2.0:
                charge.price_percentile = 95
            else:
                charge.price_percentile = 99

    def _check_overcharge(
        self, charge: ExtractedCharge, baseline: ProcedureBaseline
    ) -> Optional[ChargeFinding]:
        """Check if a charge is significantly above market rates."""
        if not baseline.cash_median or not charge.total_price:
            return None

        ratio = float(charge.total_price / baseline.cash_median)

        if ratio >= self.SEVERE_OVERCHARGE_THRESHOLD:
            potential_savings = charge.total_price - baseline.cash_median
            charge.potential_savings = potential_savings

            return ChargeFinding(
                charge_id=str(charge.id),
                finding_type="overcharge",
                severity="critical",
                title=f"Significant overcharge detected",
                description=(
                    f"This charge of ${charge.total_price:,.2f} is {ratio:.1f}x the "
                    f"regional median of ${baseline.cash_median:,.2f}. "
                    f"You may be able to negotiate a lower rate."
                ),
                potential_savings=potential_savings,
                market_rate=baseline.cash_median,
                your_rate=charge.total_price,
                percentile=charge.price_percentile,
            )

        elif ratio >= self.OVERCHARGE_THRESHOLD:
            potential_savings = charge.total_price - baseline.cash_median
            charge.potential_savings = potential_savings

            return ChargeFinding(
                charge_id=str(charge.id),
                finding_type="overcharge",
                severity="warning",
                title=f"Above-average pricing",
                description=(
                    f"This charge of ${charge.total_price:,.2f} is {ratio:.1f}x the "
                    f"regional median of ${baseline.cash_median:,.2f}. "
                    f"Consider asking for an itemized bill."
                ),
                potential_savings=potential_savings,
                market_rate=baseline.cash_median,
                your_rate=charge.total_price,
                percentile=charge.price_percentile,
            )

        return None

    def _find_similar_baseline(self, description: str) -> Optional[ProcedureBaseline]:
        """Try to find a baseline for a charge by description matching."""
        # Simplified approach - look for common procedure keywords
        keywords = description.lower().split()
        common_procedures = {
            "xray": "71046",
            "x-ray": "71046",
            "ct": "70450",
            "mri": "70553",
            "ultrasound": "76700",
            "ecg": "93000",
            "ekg": "93000",
            "blood": "80053",
            "urinalysis": "81003",
            "cbc": "85025",
        }

        for keyword in keywords:
            if keyword in common_procedures:
                code = common_procedures[keyword]
                procedure = (
                    self.db.query(ProcedureCode)
                    .filter(ProcedureCode.code == code)
                    .first()
                )
                if procedure:
                    return (
                        self.db.query(ProcedureBaseline)
                        .filter(ProcedureBaseline.procedure_code_id == procedure.id)
                        .first()
                    )

        return None

    def _analyze_bill_level(
        self,
        bill: UploadedBill,
        charge_findings: list[ChargeFinding],
        ocr_validation: Optional[dict] = None
    ) -> list[BillFinding]:
        """Analyze bill-level issues like duplicates and OCR quality."""
        findings = []

        # CRITICAL: Check OCR quality first
        if ocr_validation:
            if ocr_validation.get("requires_review"):
                # High failure rate - warn user about OCR quality
                invalid_count = ocr_validation.get("invalid_count", 0)
                charges_checked = ocr_validation.get("charges_checked", 0)
                confidence = ocr_validation.get("overall_confidence", 0)

                findings.append(
                    BillFinding(
                        finding_type="ocr_quality",
                        severity="critical",
                        title="Bill scan quality concerns",
                        description=(
                            f"Our automated reading of your bill detected potential errors in "
                            f"{invalid_count} of {charges_checked} charges we could verify. "
                            f"Overall confidence: {confidence:.0%}. "
                            f"Please double-check the amounts shown against your original bill "
                            f"before taking action on our recommendations."
                        ),
                    )
                )
            elif ocr_validation.get("overall_confidence", 1.0) < self.OCR_CONFIDENCE_MIN:
                # Moderate concern about confidence
                confidence = ocr_validation.get("overall_confidence", 0)
                findings.append(
                    BillFinding(
                        finding_type="ocr_quality",
                        severity="warning",
                        title="Some charges may need verification",
                        description=(
                            f"Our confidence in reading some charges is {confidence:.0%}. "
                            f"We recommend verifying key amounts against your original bill."
                        ),
                    )
                )

        # Check for potential duplicates
        duplicates = self._find_duplicate_charges(bill.charges)
        if duplicates:
            findings.append(
                BillFinding(
                    finding_type="duplicate",
                    severity="warning",
                    title="Potential duplicate charges detected",
                    description=(
                        f"Found {len(duplicates)} potential duplicate charges. "
                        f"Request an itemized bill to verify."
                    ),
                    affected_charges=[str(c.id) for pair in duplicates for c in pair],
                )
            )

        # Check for missing itemization
        vague_descriptions = [
            c for c in bill.charges
            if c.description and len(c.description) < 20
            and c.total_price and c.total_price > 500
        ]
        if vague_descriptions:
            findings.append(
                BillFinding(
                    finding_type="itemization",
                    severity="info",
                    title="Vague charge descriptions",
                    description=(
                        f"{len(vague_descriptions)} charges have vague descriptions. "
                        f"Request a fully itemized bill for transparency."
                    ),
                    affected_charges=[str(c.id) for c in vague_descriptions],
                )
            )

        # Check total vs sum of charges
        if bill.total_billed and bill.charges:
            charges_sum = sum(c.total_price for c in bill.charges if c.total_price) or Decimal("0")
            if charges_sum > 0:
                difference = abs(bill.total_billed - charges_sum)
                if difference > 100:  # More than $100 discrepancy
                    findings.append(
                        BillFinding(
                            finding_type="discrepancy",
                            severity="warning",
                            title="Bill total discrepancy",
                            description=(
                                f"The stated total (${bill.total_billed:,.2f}) differs from "
                                f"the sum of charges (${charges_sum:,.2f}) by ${difference:,.2f}. "
                                f"Request clarification."
                            ),
                        )
                    )

        return findings

    def _find_duplicate_charges(
        self, charges: list[ExtractedCharge]
    ) -> list[tuple[ExtractedCharge, ExtractedCharge]]:
        """Find potential duplicate charges."""
        duplicates = []

        for i, charge1 in enumerate(charges):
            for charge2 in charges[i + 1:]:
                # Same code and similar price
                if (
                    charge1.procedure_code
                    and charge1.procedure_code == charge2.procedure_code
                    and charge1.total_price
                    and charge2.total_price
                ):
                    price_diff = abs(charge1.total_price - charge2.total_price)
                    avg_price = (charge1.total_price + charge2.total_price) / 2
                    if price_diff / avg_price < 0.1:  # Within 10%
                        duplicates.append((charge1, charge2))

        return duplicates

    def _calculate_risk_score(
        self,
        bill: UploadedBill,
        charge_findings: list[ChargeFinding],
        bill_findings: list[BillFinding],
        flagged_count: int,
    ) -> float:
        """Calculate overall risk score (0-10)."""
        score = 0.0

        # Base score from flagged items ratio
        if bill.charges:
            flagged_ratio = flagged_count / len(bill.charges)
            score += flagged_ratio * 3  # Max 3 points

        # Points for critical findings
        critical_count = sum(1 for f in charge_findings if f.severity == "critical")
        score += min(critical_count * 1.5, 4)  # Max 4 points

        # Points for warning findings
        warning_count = sum(1 for f in charge_findings if f.severity == "warning")
        score += min(warning_count * 0.5, 2)  # Max 2 points

        # Points for bill-level findings
        score += len(bill_findings) * 0.5  # 0.5 per finding

        return min(score, 10.0)

    def _get_risk_tier(self, score: float) -> str:
        """Convert risk score to tier."""
        if score < 3:
            return "low"
        elif score < 6:
            return "medium"
        else:
            return "high"

    def _generate_recommendations(
        self,
        bill: UploadedBill,
        charge_findings: list[ChargeFinding],
        bill_findings: list[BillFinding],
        potential_savings: Decimal,
    ) -> list[Recommendation]:
        """Generate actionable recommendations."""
        recommendations = []
        priority = 1

        # CRITICAL: If OCR quality issues, recommend verification FIRST
        if any(f.finding_type == "ocr_quality" for f in bill_findings):
            ocr_finding = next(f for f in bill_findings if f.finding_type == "ocr_quality")
            if ocr_finding.severity == "critical":
                recommendations.append(
                    Recommendation(
                        priority=priority,
                        action="Verify bill amounts before proceeding",
                        description=(
                            "We detected potential errors reading your bill. Before taking "
                            "any action, please compare the amounts shown in our analysis "
                            "with your original bill to ensure accuracy."
                        ),
                        difficulty="easy",
                    )
                )
                priority += 1

        # Recommendation: Request itemized bill
        if any(f.finding_type == "itemization" for f in bill_findings) or len(bill.charges) < 5:
            recommendations.append(
                Recommendation(
                    priority=priority,
                    action="Request an itemized bill",
                    description=(
                        "Ask the billing department for a fully itemized bill showing "
                        "each service, its code, and price. This is your right under federal law."
                    ),
                    difficulty="easy",
                )
            )
            priority += 1

        # Recommendation: Negotiate overcharges
        overcharge_findings = [f for f in charge_findings if f.finding_type == "overcharge"]
        if overcharge_findings:
            total_overcharge_savings = sum(
                f.potential_savings for f in overcharge_findings if f.potential_savings
            )
            recommendations.append(
                Recommendation(
                    priority=priority,
                    action="Negotiate overcharged items",
                    description=(
                        f"Contact the billing department to negotiate {len(overcharge_findings)} "
                        f"items that appear overpriced compared to regional averages. "
                        f"Ask them to match the fair market rate."
                    ),
                    potential_savings=total_overcharge_savings,
                    difficulty="medium",
                )
            )
            priority += 1

        # Recommendation: Check for duplicates
        if any(f.finding_type == "duplicate" for f in bill_findings):
            recommendations.append(
                Recommendation(
                    priority=priority,
                    action="Verify no duplicate charges",
                    description=(
                        "We detected potential duplicate charges. Ask the billing department "
                        "to verify each charge and remove any duplicates."
                    ),
                    difficulty="easy",
                )
            )
            priority += 1

        # Recommendation: Ask about financial assistance
        if bill.patient_responsibility and bill.patient_responsibility > 1000:
            recommendations.append(
                Recommendation(
                    priority=priority,
                    action="Ask about financial assistance",
                    description=(
                        "Many hospitals offer financial assistance programs or payment plans. "
                        "Ask if you qualify for charity care or a payment arrangement."
                    ),
                    difficulty="easy",
                )
            )
            priority += 1

        # Recommendation: Generate dispute letter
        if potential_savings > 200:
            recommendations.append(
                Recommendation(
                    priority=priority,
                    action="Send a formal dispute letter",
                    description=(
                        "Use our dispute letter generator to create a formal letter "
                        "challenging the overcharged items with market rate evidence."
                    ),
                    potential_savings=potential_savings,
                    difficulty="medium",
                )
            )
            priority += 1

        # Recommendation: Compare with Good Faith Estimate
        recommendations.append(
            Recommendation(
                priority=priority,
                action="Compare with Good Faith Estimate",
                description=(
                    "If you received a Good Faith Estimate before your procedure, "
                    "compare it with this bill. Under the No Surprises Act, you may "
                    "be able to dispute charges that exceed the estimate by $400+."
                ),
                difficulty="medium",
            )
        )

        return recommendations

    def get_analysis_summary(self, bill_id: UUID) -> dict:
        """Get a summary of the bill analysis."""
        analysis = (
            self.db.query(BillAnalysis)
            .filter(BillAnalysis.bill_id == bill_id)
            .first()
        )

        if not analysis:
            return {"status": "not_analyzed"}

        return {
            "status": "analyzed",
            "total_charges": float(analysis.total_charges) if analysis.total_charges else 0,
            "flagged_items": analysis.flagged_line_items,
            "potential_savings": {
                "low": float(analysis.potential_savings_low) if analysis.potential_savings_low else 0,
                "high": float(analysis.potential_savings_high) if analysis.potential_savings_high else 0,
            },
            "risk_score": float(analysis.overall_risk_score) if analysis.overall_risk_score else 0,
            "risk_tier": analysis.risk_tier,
            "findings_count": len(analysis.findings) if analysis.findings else 0,
            "recommendations_count": len(analysis.recommendations) if analysis.recommendations else 0,
        }
