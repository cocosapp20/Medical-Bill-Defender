"""
Bill Audit Controller - The 100% Knockdown Protocol

Master controller that orchestrates all 5 defense filters in order:
1. Charity Care (The Poverty Shield)
2. Coding Audit (The Fraud Scan)
3. No Surprises Act (The Legal Technicality)
4. Price Benchmarking (The Defender Core)
5. Lump Sum Settlement (The Final Offer)

Each filter can potentially eliminate or reduce the bill. They're ordered
from strongest (charity = 100% write-off) to fallback (settlement = best deal).

Usage:
    auditor = BillAuditController(db)
    result = auditor.audit_bill(bill_data, patient_data)
    # result.primary_strategy contains the recommended approach
    # result.all_findings contains findings from all filters
"""

import logging
from dataclasses import dataclass, field
from decimal import Decimal
from typing import Optional, List, Dict, Any
from datetime import date
from enum import Enum

from sqlalchemy.orm import Session

from app.services.charity_care import CharityCareService, CharityCareResult
from app.services.coding_audit import (
    CodingAuditService, CodingAuditResult, BillLineItem, CodingError
)
from app.services.no_surprises_act import (
    NoSurprisesActService, NSACheckResult, NSAViolation,
    ServiceType, ProviderNetworkStatus
)
from app.services.price_benchmark import (
    PriceBenchmarkService, BenchmarkResult, PriceComparison
)
from app.services.lump_sum_settlement import (
    LumpSumSettlementService, SettlementResult, SettlementOption
)

logger = logging.getLogger(__name__)


class DefenseStrategy(Enum):
    """Primary defense strategy recommendation."""
    CHARITY_CARE = "charity_care"           # Filter 1: Demand 100% write-off
    CODING_DISPUTE = "coding_dispute"       # Filter 2: Challenge coding errors
    NSA_VIOLATION = "nsa_violation"         # Filter 3: Federal law violation
    PRICE_NEGOTIATION = "price_negotiation"  # Filter 4: Negotiate to fair price
    SETTLEMENT = "settlement"               # Filter 5: Cash settlement offer
    COMBINED = "combined"                   # Multiple strategies applicable


class Severity(Enum):
    """Overall severity of bill issues."""
    CRITICAL = "critical"    # Definite violations, strong case
    HIGH = "high"           # Significant issues, good case
    MEDIUM = "medium"       # Some issues, moderate case
    LOW = "low"            # Minor issues, weak case
    NONE = "none"          # No issues found


@dataclass
class FilterResult:
    """Result from a single defense filter."""
    filter_name: str
    filter_number: int
    applicable: bool
    disputed_amount: Decimal
    discount_potential: float  # 0.0 to 1.0
    severity: Severity
    summary: str
    action_required: str
    details: Any  # Filter-specific result object


@dataclass
class BillAuditResult:
    """Complete audit result with all filter findings."""
    # Original bill info
    original_amount: Decimal
    provider_name: str
    service_date: date

    # Primary recommendation
    primary_strategy: DefenseStrategy
    primary_summary: str
    estimated_savings: Decimal
    confidence_level: str  # high, medium, low

    # All filter results
    filter_results: List[FilterResult]

    # Dispute components
    total_disputable_amount: Decimal
    coding_errors_found: int
    nsa_violations_found: int
    overcharge_percent: float

    # Generated documents
    dispute_letter: str
    negotiation_script: str

    # Next steps
    recommended_actions: List[str]
    timeline: List[Dict[str, str]]

    # Metadata
    audit_timestamp: str
    data_sources_used: List[str]


class BillAuditController:
    """
    Master controller for the 100% Knockdown Protocol.

    Runs all 5 defense filters and synthesizes findings into
    a comprehensive audit report with actionable recommendations.
    """

    def __init__(self, db: Session):
        self.db = db
        self.charity_service = CharityCareService(db)
        self.coding_service = CodingAuditService(db)
        self.nsa_service = NoSurprisesActService(db)
        self.benchmark_service = PriceBenchmarkService(db)
        self.settlement_service = LumpSumSettlementService(db)

    def audit_bill(
        self,
        # Bill information
        bill_amount: Decimal,
        provider_name: str,
        service_date: date,
        line_items: List[Dict[str, Any]],

        # Patient financial information
        annual_income: Decimal,
        household_size: int,

        # Service context
        is_emergency: bool = False,
        facility_in_network: bool = True,
        has_insurance: bool = True,

        # Optional context
        patient_zip: Optional[str] = None,
        signed_oon_consent: bool = False,
        received_gfe: bool = True,
        hospital_is_nonprofit: bool = True,
        state: Optional[str] = None,
    ) -> BillAuditResult:
        """
        Run the complete 100% Knockdown Protocol.

        Args:
            bill_amount: Total amount billed
            provider_name: Name of hospital/provider
            service_date: Date of service
            line_items: List of charges with CPT codes and amounts
            annual_income: Patient's annual household income
            household_size: Number in household
            is_emergency: Was this emergency care?
            facility_in_network: Is facility in-network?
            has_insurance: Does patient have insurance?
            patient_zip: Patient zip code
            signed_oon_consent: Did patient sign OON consent?
            received_gfe: Did patient receive good faith estimate?
            hospital_is_nonprofit: Is hospital 501(c)(3)?
            state: State code

        Returns:
            BillAuditResult with complete analysis and recommendations
        """
        filter_results = []
        data_sources = []

        # ============================================
        # FILTER 1: CHARITY CARE (The Poverty Shield)
        # ============================================
        logger.info("Running Filter 1: Charity Care Check")
        charity_result = self._run_charity_filter(
            annual_income, household_size, hospital_is_nonprofit, state
        )
        filter_results.append(charity_result)

        if charity_result.applicable:
            logger.info(f"Charity care eligible: {charity_result.discount_potential*100:.0f}% potential")

        # ============================================
        # FILTER 2: CODING AUDIT (The Fraud Scan)
        # ============================================
        logger.info("Running Filter 2: Coding Audit")
        bill_line_items = self._convert_to_bill_items(line_items, service_date)
        coding_result = self._run_coding_filter(bill_line_items)
        filter_results.append(coding_result)

        if coding_result.applicable:
            logger.info(f"Coding errors found: ${coding_result.disputed_amount:,.2f}")
            data_sources.append("CMS NCCI Edits Database")
            data_sources.append("CMS MUE Limits")

        # ============================================
        # FILTER 3: NO SURPRISES ACT (Legal Technicality)
        # ============================================
        logger.info("Running Filter 3: No Surprises Act Check")
        nsa_result = self._run_nsa_filter(
            service_date, is_emergency, facility_in_network,
            has_insurance, bill_amount, line_items,
            received_gfe, signed_oon_consent
        )
        filter_results.append(nsa_result)

        if nsa_result.applicable:
            logger.info(f"NSA violations found: ${nsa_result.disputed_amount:,.2f}")
            data_sources.append("No Surprises Act (Public Law 116-260)")

        # ============================================
        # FILTER 4: PRICE BENCHMARKING (Defender Core)
        # ============================================
        logger.info("Running Filter 4: Price Benchmarking")
        benchmark_result = self._run_benchmark_filter(
            line_items, patient_zip
        )
        filter_results.append(benchmark_result)

        if benchmark_result.applicable:
            logger.info(f"Overcharge detected: {benchmark_result.details.average_overcharge_percent:.0f}%")
            data_sources.append("Hospital Price Transparency Data (45 CFR 180)")
            data_sources.extend(benchmark_result.details.supporting_data.get('hospitals_compared', [])[:5])

        # ============================================
        # FILTER 5: LUMP SUM SETTLEMENT (Final Offer)
        # ============================================
        logger.info("Running Filter 5: Settlement Calculation")

        # Use fair price from benchmarking if available
        fair_price = None
        if benchmark_result.applicable:
            fair_price = benchmark_result.details.total_fair_price

        settlement_result = self._run_settlement_filter(
            bill_amount, annual_income, household_size, fair_price
        )
        filter_results.append(settlement_result)

        # ============================================
        # SYNTHESIZE RESULTS
        # ============================================
        primary_strategy, primary_summary, confidence = self._determine_primary_strategy(
            filter_results, bill_amount
        )

        estimated_savings = self._calculate_estimated_savings(
            filter_results, bill_amount, primary_strategy
        )

        # Count issues
        coding_errors = 0
        nsa_violations = 0
        if coding_result.details:
            coding_errors = len(coding_result.details.errors_found)
        if nsa_result.details:
            nsa_violations = len(nsa_result.details.violations_found)

        overcharge_pct = 0.0
        if benchmark_result.details:
            overcharge_pct = benchmark_result.details.average_overcharge_percent

        # Calculate total disputable
        total_disputable = sum(
            fr.disputed_amount for fr in filter_results if fr.applicable
        )

        # Generate documents
        dispute_letter = self._generate_master_dispute_letter(
            provider_name, bill_amount, filter_results, estimated_savings
        )
        negotiation_script = self._generate_master_negotiation_script(
            bill_amount, filter_results, primary_strategy
        )

        # Build timeline
        recommended_actions = self._build_action_list(filter_results, primary_strategy)
        timeline = self._build_timeline(filter_results, primary_strategy)

        from datetime import datetime

        return BillAuditResult(
            original_amount=bill_amount,
            provider_name=provider_name,
            service_date=service_date,
            primary_strategy=primary_strategy,
            primary_summary=primary_summary,
            estimated_savings=estimated_savings,
            confidence_level=confidence,
            filter_results=filter_results,
            total_disputable_amount=total_disputable,
            coding_errors_found=coding_errors,
            nsa_violations_found=nsa_violations,
            overcharge_percent=overcharge_pct,
            dispute_letter=dispute_letter,
            negotiation_script=negotiation_script,
            recommended_actions=recommended_actions,
            timeline=timeline,
            audit_timestamp=datetime.utcnow().isoformat(),
            data_sources_used=data_sources,
        )

    def _run_charity_filter(
        self,
        annual_income: Decimal,
        household_size: int,
        hospital_is_nonprofit: bool,
        state: Optional[str],
    ) -> FilterResult:
        """Run charity care eligibility check."""
        result = self.charity_service.check_eligibility(
            annual_income=annual_income,
            household_size=household_size,
            hospital_is_nonprofit=hospital_is_nonprofit,
            state=state,
        )

        if result.eligible:
            severity = Severity.CRITICAL if result.estimated_discount >= 0.9 else Severity.HIGH
            action = result.recommended_action
        else:
            severity = Severity.NONE
            action = "Not eligible for charity care - proceed to next filter"

        return FilterResult(
            filter_name="Charity Care (The Poverty Shield)",
            filter_number=1,
            applicable=result.eligible,
            disputed_amount=Decimal('0'),  # Full write-off, not disputed amount
            discount_potential=result.estimated_discount or 0.0,
            severity=severity,
            summary=result.recommended_action,
            action_required=action,
            details=result,
        )

    def _run_coding_filter(
        self,
        line_items: List[BillLineItem],
    ) -> FilterResult:
        """Run coding audit for fraud/errors."""
        result = self.coding_service.audit_bill(line_items)

        if result.errors_found:
            # Determine severity based on error types
            if any(e.severity == 'critical' for e in result.errors_found):
                severity = Severity.CRITICAL
            elif any(e.severity == 'high' for e in result.errors_found):
                severity = Severity.HIGH
            else:
                severity = Severity.MEDIUM

            summary = (
                f"Found {len(result.errors_found)} coding errors: "
                f"${result.total_disputed_amount:,.2f} disputable"
            )
        else:
            severity = Severity.NONE
            summary = "No coding errors detected"

        return FilterResult(
            filter_name="Coding Audit (The Fraud Scan)",
            filter_number=2,
            applicable=len(result.errors_found) > 0,
            disputed_amount=result.total_disputed_amount,
            discount_potential=0.0,  # This is disputed, not discount
            severity=severity,
            summary=summary,
            action_required=result.recommended_action,
            details=result,
        )

    def _run_nsa_filter(
        self,
        service_date: date,
        is_emergency: bool,
        facility_in_network: bool,
        has_insurance: bool,
        bill_amount: Decimal,
        line_items: List[Dict[str, Any]],
        received_gfe: bool,
        signed_consent: bool,
    ) -> FilterResult:
        """Run No Surprises Act compliance check."""
        service_type = ServiceType.EMERGENCY if is_emergency else ServiceType.NON_EMERGENCY
        facility_status = (
            ProviderNetworkStatus.IN_NETWORK if facility_in_network
            else ProviderNetworkStatus.OUT_OF_NETWORK
        )

        result = self.nsa_service.check_bill(
            bill_date=service_date,
            service_type=service_type,
            facility_network_status=facility_status,
            has_insurance=has_insurance,
            total_billed=bill_amount,
            patient_responsibility=bill_amount,
            line_items=line_items,
            received_good_faith_estimate=received_gfe,
            signed_consent_waiver=signed_consent,
        )

        if result.violations_found:
            if any(v.severity == 'critical' for v in result.violations_found):
                severity = Severity.CRITICAL
            else:
                severity = Severity.HIGH

            summary = (
                f"Found {len(result.violations_found)} No Surprises Act violations: "
                f"${result.total_disputed_amount:,.2f} illegal charges"
            )
        else:
            severity = Severity.NONE
            summary = "No NSA violations detected"

        return FilterResult(
            filter_name="No Surprises Act (The Legal Shield)",
            filter_number=3,
            applicable=len(result.violations_found) > 0,
            disputed_amount=result.total_disputed_amount,
            discount_potential=0.0,
            severity=severity,
            summary=summary,
            action_required=result.recommended_action,
            details=result,
        )

    def _run_benchmark_filter(
        self,
        line_items: List[Dict[str, Any]],
        patient_zip: Optional[str],
    ) -> FilterResult:
        """Run price benchmarking analysis."""
        # Convert line items to format expected by benchmark service
        charges = [
            {
                'cpt_code': item.get('cpt_code', ''),
                'amount': item.get('amount', 0),
                'description': item.get('description', ''),
            }
            for item in line_items
        ]

        result = self.benchmark_service.benchmark_bill(charges, patient_zip)

        if result.average_overcharge_percent > 50:
            if result.average_overcharge_percent > 200:
                severity = Severity.CRITICAL
            elif result.average_overcharge_percent > 100:
                severity = Severity.HIGH
            else:
                severity = Severity.MEDIUM

            summary = (
                f"Overcharged by {result.average_overcharge_percent:.0f}%: "
                f"${result.total_overcharge:,.2f} above fair market price"
            )
            applicable = True
        else:
            severity = Severity.LOW
            summary = "Prices within normal range"
            applicable = False

        return FilterResult(
            filter_name="Price Benchmarking (The Defender Core)",
            filter_number=4,
            applicable=applicable,
            disputed_amount=result.total_overcharge,
            discount_potential=float(result.total_overcharge / result.total_billed) if result.total_billed > 0 else 0,
            severity=severity,
            summary=summary,
            action_required=result.recommended_action,
            details=result,
        )

    def _run_settlement_filter(
        self,
        bill_amount: Decimal,
        annual_income: Decimal,
        household_size: int,
        fair_market_price: Optional[Decimal],
    ) -> FilterResult:
        """Calculate settlement options."""
        result = self.settlement_service.calculate_settlement(
            bill_amount=bill_amount,
            annual_income=annual_income,
            household_size=household_size,
            fair_market_price=fair_market_price,
        )

        discount_pct = result.recommended_discount_percent

        return FilterResult(
            filter_name="Settlement Calculator (The Final Offer)",
            filter_number=5,
            applicable=True,  # Settlement is always an option
            disputed_amount=Decimal('0'),
            discount_potential=discount_pct / 100,
            severity=Severity.MEDIUM,
            summary=f"Best settlement: ${result.recommended_offer:,.2f} ({discount_pct:.0f}% off)",
            action_required=(
                f"If other strategies fail, offer ${result.recommended_offer:,.2f} "
                f"as full settlement"
            ),
            details=result,
        )

    def _convert_to_bill_items(
        self,
        line_items: List[Dict[str, Any]],
        service_date: date,
    ) -> List[BillLineItem]:
        """Convert dict line items to BillLineItem objects."""
        return [
            BillLineItem(
                line_number=i + 1,
                cpt_code=item.get('cpt_code', ''),
                description=item.get('description', ''),
                quantity=item.get('quantity', 1),
                unit_price=Decimal(str(item.get('unit_price', item.get('amount', 0)))),
                total_price=Decimal(str(item.get('amount', 0))),
                service_date=item.get('service_date', service_date),
                modifier=item.get('modifier'),
            )
            for i, item in enumerate(line_items)
        ]

    def _determine_primary_strategy(
        self,
        filter_results: List[FilterResult],
        bill_amount: Decimal,
    ) -> tuple[DefenseStrategy, str, str]:
        """Determine the primary recommended strategy."""
        # Check filters in order of strength

        # Filter 1: Charity Care (strongest - 100% write-off possible)
        charity = filter_results[0]
        if charity.applicable and charity.discount_potential >= 0.9:
            return (
                DefenseStrategy.CHARITY_CARE,
                "DEMAND 100% CHARITY WRITE-OFF. You qualify for full debt forgiveness.",
                "high"
            )

        # Filter 3: NSA Violations (federal law)
        nsa = filter_results[2]
        if nsa.applicable and nsa.severity == Severity.CRITICAL:
            return (
                DefenseStrategy.NSA_VIOLATION,
                f"FILE NO SURPRISES ACT DISPUTE. Federal law violations found: ${nsa.disputed_amount:,.2f}",
                "high"
            )

        # Filter 2: Coding Errors
        coding = filter_results[1]
        if coding.applicable and coding.severity in [Severity.CRITICAL, Severity.HIGH]:
            return (
                DefenseStrategy.CODING_DISPUTE,
                f"DEMAND CORRECTION of {len(coding.details.errors_found)} coding errors: ${coding.disputed_amount:,.2f}",
                "high" if coding.severity == Severity.CRITICAL else "medium"
            )

        # Filter 4: Price Overcharging
        benchmark = filter_results[3]
        if benchmark.applicable and benchmark.severity in [Severity.CRITICAL, Severity.HIGH]:
            return (
                DefenseStrategy.PRICE_NEGOTIATION,
                f"NEGOTIATE to fair price. Overcharged by {benchmark.details.average_overcharge_percent:.0f}%",
                "medium"
            )

        # Check for multiple applicable filters
        applicable_count = sum(1 for fr in filter_results[:-1] if fr.applicable)
        if applicable_count >= 2:
            return (
                DefenseStrategy.COMBINED,
                "Multiple defense strategies applicable. Use combined approach.",
                "medium"
            )

        # Filter 5: Settlement (fallback)
        settlement = filter_results[4]
        return (
            DefenseStrategy.SETTLEMENT,
            f"OFFER CASH SETTLEMENT of ${settlement.details.recommended_offer:,.2f}",
            "medium"
        )

    def _calculate_estimated_savings(
        self,
        filter_results: List[FilterResult],
        bill_amount: Decimal,
        primary_strategy: DefenseStrategy,
    ) -> Decimal:
        """Calculate estimated savings based on strategy."""
        if primary_strategy == DefenseStrategy.CHARITY_CARE:
            # Full write-off potential
            return bill_amount * Decimal(str(filter_results[0].discount_potential))

        elif primary_strategy == DefenseStrategy.NSA_VIOLATION:
            return filter_results[2].disputed_amount

        elif primary_strategy == DefenseStrategy.CODING_DISPUTE:
            return filter_results[1].disputed_amount

        elif primary_strategy == DefenseStrategy.PRICE_NEGOTIATION:
            return filter_results[3].disputed_amount

        elif primary_strategy == DefenseStrategy.SETTLEMENT:
            settlement = filter_results[4].details
            return bill_amount - settlement.recommended_offer

        else:  # COMBINED
            # Sum of all disputable amounts, capped at bill total
            total = sum(fr.disputed_amount for fr in filter_results if fr.applicable)
            return min(total, bill_amount)

    def _generate_master_dispute_letter(
        self,
        provider_name: str,
        bill_amount: Decimal,
        filter_results: List[FilterResult],
        estimated_savings: Decimal,
    ) -> str:
        """Generate comprehensive dispute letter."""
        from datetime import datetime

        # Gather all applicable issues
        issues = []
        for fr in filter_results:
            if fr.applicable and fr.disputed_amount > 0:
                issues.append({
                    'filter': fr.filter_name,
                    'summary': fr.summary,
                    'amount': fr.disputed_amount,
                    'action': fr.action_required,
                })

        issues_text = ""
        for i, issue in enumerate(issues, 1):
            issues_text += f"""
ISSUE {i}: {issue['filter']}
{issue['summary']}
Disputed Amount: ${issue['amount']:,.2f}
Required Action: {issue['action']}
"""

        # Check for charity care eligibility
        charity_text = ""
        if filter_results[0].applicable:
            charity_text = f"""
FINANCIAL ASSISTANCE REQUEST:
I am also applying for Financial Assistance under your hospital's charity care
policy pursuant to IRS Section 501(r). My income qualifies me for a
{filter_results[0].discount_potential*100:.0f}% reduction under federal guidelines.
"""

        letter = f"""
{date.today().strftime('%B %d, %Y')}

{provider_name}
Patient Financial Services
Attn: Billing Dispute Department

RE: FORMAL BILLING DISPUTE
Account Number: [ACCOUNT NUMBER]
Date of Service: [SERVICE DATE]
Original Bill Amount: ${bill_amount:,.2f}
Total Disputed: ${estimated_savings:,.2f}

To Whom It May Concern:

I am writing to formally dispute charges on my account. After careful review of
my itemized bill and relevant federal regulations, I have identified significant
billing issues that must be addressed.

IDENTIFIED ISSUES:
{issues_text}
{charity_text}
LEGAL BASIS:

This dispute is based on:
1. CMS Hospital Price Transparency Rule (45 CFR 180)
2. National Correct Coding Initiative (NCCI) bundling requirements
3. No Surprises Act (Public Law 116-260)
4. IRS Section 501(r) charity care requirements (if applicable)
5. State consumer protection laws

REQUESTED ACTION:

1. Immediately correct the disputed charges totaling ${estimated_savings:,.2f}
2. Provide documentation supporting any charges you believe are correct
3. Suspend collection activity pending resolution
4. Process any financial assistance applications

I reserve all rights under federal and state law. If this dispute is not resolved
satisfactorily within 30 days, I will file complaints with:
- Centers for Medicare & Medicaid Services (CMS)
- State Insurance Commissioner
- State Attorney General
- Consumer Financial Protection Bureau

Sincerely,

[PATIENT NAME]

Enclosures:
- Itemized bill markup showing disputed items
- Supporting documentation
- Financial assistance application (if applicable)
"""
        return letter.strip()

    def _generate_master_negotiation_script(
        self,
        bill_amount: Decimal,
        filter_results: List[FilterResult],
        primary_strategy: DefenseStrategy,
    ) -> str:
        """Generate comprehensive negotiation script."""
        # Get relevant details
        settlement = filter_results[4].details
        benchmark = filter_results[3].details if filter_results[3].applicable else None

        opening = {
            DefenseStrategy.CHARITY_CARE: (
                "I'm calling about my bill. I've reviewed your Financial Assistance Policy "
                "and I qualify for charity care based on my income. I'd like to start that application."
            ),
            DefenseStrategy.CODING_DISPUTE: (
                "I'm calling to dispute several coding errors on my bill. I've identified "
                f"{len(filter_results[1].details.errors_found)} NCCI and MUE violations that need to be corrected."
            ),
            DefenseStrategy.NSA_VIOLATION: (
                "I'm calling about No Surprises Act violations on my bill. These charges "
                "are federally illegal and must be removed immediately."
            ),
            DefenseStrategy.PRICE_NEGOTIATION: (
                "I'm calling to negotiate my bill. I've researched hospital price transparency "
                "data and found your charges are significantly above fair market rates."
            ),
            DefenseStrategy.SETTLEMENT: (
                f"I'm calling to discuss a settlement. I've reviewed my bill and I'm prepared "
                f"to offer ${settlement.recommended_offer:,.2f} as payment in full today."
            ),
            DefenseStrategy.COMBINED: (
                "I'm calling about multiple issues with my bill including coding errors, "
                "potential legal violations, and overcharging. I need to speak with a supervisor."
            ),
        }

        script = f"""
MASTER NEGOTIATION SCRIPT
=========================

OPENING STATEMENT:
"{opening.get(primary_strategy, opening[DefenseStrategy.SETTLEMENT])}"

KEY TALKING POINTS:

1. ESTABLISH AUTHORITY:
   "I've done my research using public hospital price data and federal billing rules.
   I know exactly what fair pricing looks like and what violations exist on this bill."

2. CITE SPECIFIC ISSUES:
"""
        for fr in filter_results[:-1]:
            if fr.applicable:
                script += f"   - {fr.filter_name}: {fr.summary}\n"

        script += f"""
3. MAKE YOUR DEMAND:
   "Based on my research, I'm disputing ${sum(fr.disputed_amount for fr in filter_results if fr.applicable):,.2f}
   in charges. I expect these to be corrected or explained with documentation."

4. OFFER RESOLUTION:
   "I want to resolve this today. If you can correct these issues, I'm prepared to
   pay ${settlement.recommended_offer:,.2f} immediately as payment in full."

5. ESCALATION PATH:
   "If we can't resolve this, I'll need to file formal complaints with CMS, the
   state insurance commissioner, and attorney general. I'd prefer to avoid that."

OBJECTION HANDLERS:

"We can't discount the bill":
→ "I'm not asking for a discount - I'm asking you to follow federal billing rules.
   These charges violate CMS guidelines. Would you like me to cite the specific rules?"

"You need to speak with a different department":
→ "I understand. Can you warm-transfer me? I'll hold. Before you transfer, can you
   note in my account that I'm disputing ${sum(fr.disputed_amount for fr in filter_results if fr.applicable):,.2f} in charges?"

"The charges are correct":
→ "Then please provide documentation. Specifically, I need to see your chargemaster
   entries and how they comply with [cite relevant rule]. I'll wait for that documentation
   before making any payment."

CLOSING:
"So we've agreed to [summarize agreement]. Can you send me written confirmation
of this? I'd like your name and a reference number for this call."
"""
        return script.strip()

    def _build_action_list(
        self,
        filter_results: List[FilterResult],
        primary_strategy: DefenseStrategy,
    ) -> List[str]:
        """Build prioritized action list."""
        actions = []

        if primary_strategy == DefenseStrategy.CHARITY_CARE:
            actions.extend([
                "1. Complete hospital's Financial Assistance Application",
                "2. Gather income documentation (pay stubs, tax return)",
                "3. Submit application with cover letter citing IRS 501(r)",
                "4. Request suspension of collection during review",
            ])

        elif primary_strategy == DefenseStrategy.NSA_VIOLATION:
            actions.extend([
                "1. Send written dispute citing No Surprises Act violations",
                "2. File complaint with HHS (1-800-985-3059)",
                "3. File complaint with state insurance commissioner",
                "4. Request removal of illegal charges",
            ])

        elif primary_strategy == DefenseStrategy.CODING_DISPUTE:
            actions.extend([
                "1. Request itemized bill with CPT codes",
                "2. Send formal dispute letter citing NCCI/MUE violations",
                "3. Demand correction of coding errors",
                "4. Request updated bill after corrections",
            ])

        elif primary_strategy == DefenseStrategy.PRICE_NEGOTIATION:
            actions.extend([
                "1. Request itemized bill with individual charges",
                "2. Compare each charge to hospital price transparency data",
                "3. Send negotiation letter with fair price offer",
                "4. Be prepared to escalate to state attorney general",
            ])

        else:
            actions.extend([
                "1. Calculate maximum affordable payment",
                "2. Send settlement offer letter",
                "3. Negotiate terms (get everything in writing)",
                "4. Request 'paid in full' status upon completion",
            ])

        # Add common follow-up actions
        actions.extend([
            "5. Document all phone calls (date, time, name, content)",
            "6. Send all correspondence via certified mail",
            "7. Keep copies of everything",
        ])

        return actions

    def _build_timeline(
        self,
        filter_results: List[FilterResult],
        primary_strategy: DefenseStrategy,
    ) -> List[Dict[str, str]]:
        """Build recommended timeline."""
        timeline = [
            {
                "day": "Day 1",
                "action": "Send initial dispute letter via certified mail",
            },
            {
                "day": "Day 3",
                "action": "Call billing department to confirm receipt",
            },
            {
                "day": "Day 14",
                "action": "Follow up if no response received",
            },
            {
                "day": "Day 30",
                "action": "Deadline for hospital response",
            },
        ]

        if primary_strategy in [DefenseStrategy.NSA_VIOLATION, DefenseStrategy.CODING_DISPUTE]:
            timeline.append({
                "day": "Day 31",
                "action": "File regulatory complaints if unresolved",
            })

        if primary_strategy == DefenseStrategy.CHARITY_CARE:
            timeline.insert(2, {
                "day": "Day 7",
                "action": "Submit Financial Assistance Application",
            })

        timeline.append({
            "day": "Day 60",
            "action": "Escalate to state attorney general if needed",
        })

        return timeline


# Convenience function for quick audit
def quick_audit(
    db: Session,
    bill_amount: float,
    line_items: List[Dict[str, Any]],
    annual_income: float,
    household_size: int = 1,
    is_emergency: bool = False,
) -> Dict[str, Any]:
    """
    Quick bill audit.

    Args:
        db: Database session
        bill_amount: Total bill amount
        line_items: List of {cpt_code, amount, description}
        annual_income: Annual household income
        household_size: Number in household
        is_emergency: Was this emergency care?
    """
    controller = BillAuditController(db)
    result = controller.audit_bill(
        bill_amount=Decimal(str(bill_amount)),
        provider_name="Hospital",
        service_date=date.today(),
        line_items=line_items,
        annual_income=Decimal(str(annual_income)),
        household_size=household_size,
        is_emergency=is_emergency,
    )

    return {
        'primary_strategy': result.primary_strategy.value,
        'primary_summary': result.primary_summary,
        'estimated_savings': float(result.estimated_savings),
        'confidence_level': result.confidence_level,
        'coding_errors': result.coding_errors_found,
        'nsa_violations': result.nsa_violations_found,
        'overcharge_percent': result.overcharge_percent,
        'recommended_actions': result.recommended_actions[:5],
        'filters': [
            {
                'name': fr.filter_name,
                'applicable': fr.applicable,
                'severity': fr.severity.value,
                'summary': fr.summary,
            }
            for fr in result.filter_results
        ],
    }
