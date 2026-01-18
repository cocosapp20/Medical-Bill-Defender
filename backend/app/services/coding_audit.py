"""
Coding Audit Service (Filter 2: The Fraud Scan)

Scans medical bills for coding errors and billing fraud:
- NCCI Edits (Unbundling): Billing for components separately when they should be bundled
- Duplicate Charges: Same service billed multiple times
- MUE Checks: Medically Unlikely Edits (impossible quantities)
- Upcoding: Billing for more expensive codes than performed

Reference: https://www.cms.gov/medicare/coding-billing/national-correct-coding-initiative-edits
"""

import logging
from dataclasses import dataclass, field
from decimal import Decimal
from typing import Optional, Dict, List, Any
from datetime import datetime, date
from collections import defaultdict

from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


@dataclass
class BillLineItem:
    """A single line item from a medical bill."""
    line_number: int
    cpt_code: str
    description: str
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    service_date: date
    modifier: Optional[str] = None
    revenue_code: Optional[str] = None
    ndc_code: Optional[str] = None  # For drugs


@dataclass
class CodingError:
    """A detected coding error."""
    error_type: str  # unbundling, duplicate, mue_violation, upcoding
    severity: str  # critical, high, medium, low
    line_items: List[int]  # Line numbers involved
    description: str
    disputed_amount: Decimal
    cms_reference: Optional[str] = None
    recommended_action: str = ""


@dataclass
class CodingAuditResult:
    """Result of a coding audit."""
    errors_found: List[CodingError]
    total_disputed_amount: Decimal
    error_count_by_type: Dict[str, int]
    recommended_action: str
    audit_notes: List[str]


# Common NCCI Bundling Rules (Column 1 = includes Column 2)
# When Column 1 is billed, Column 2 should NOT be billed separately
NCCI_BUNDLES = {
    # Surgical procedures that include anesthesia monitoring
    '99140': ['94760', '94761'],  # Anesthesia includes pulse oximetry

    # Endoscopy bundles
    '43239': ['43235'],  # EGD with biopsy includes diagnostic EGD
    '45380': ['45378'],  # Colonoscopy with biopsy includes diagnostic colonoscopy
    '45385': ['45378'],  # Colonoscopy with polyp removal includes diagnostic

    # Lab panel bundles
    '80053': ['80048', '82565', '82947', '84443', '84439', '84295', '82310', '84132'],  # CMP includes these
    '80048': ['82565', '82947', '82310', '84132', '84295'],  # BMP includes these

    # E&M with procedures
    '99213': ['99211'],  # Level 3 visit includes level 1
    '99214': ['99211', '99212', '99213'],  # Level 4 includes lower levels
    '99215': ['99211', '99212', '99213', '99214'],  # Level 5 includes all lower

    # Radiology bundles
    '70553': ['70551', '70552'],  # MRI w/wo contrast includes individual studies
    '74183': ['74181', '74182'],  # CT abdomen w/wo includes individual
    '72197': ['72195', '72196'],  # MRI pelvis w/wo includes individual

    # Injection bundles
    '20610': ['20600', '20605'],  # Major joint injection includes smaller joints

    # Surgery with incision/drainage
    '10060': ['10061'],  # I&D simple includes complicated for same site
}

# Medically Unlikely Edits - Maximum units per day
# Source: CMS MUE files
MUE_LIMITS = {
    # Surgical procedures (usually 1)
    '44950': 1,  # Appendectomy
    '44970': 1,  # Laparoscopic appendectomy
    '47562': 1,  # Cholecystectomy
    '27447': 2,  # Total knee replacement (max 2 for bilateral)
    '27130': 2,  # Total hip replacement

    # Labs (reasonable limits)
    '80053': 2,  # CMP
    '80048': 2,  # BMP
    '85025': 3,  # CBC
    '84443': 3,  # TSH

    # Imaging
    '70553': 1,  # MRI brain
    '74183': 1,  # CT abdomen
    '71046': 2,  # Chest X-ray

    # E&M (per day)
    '99213': 2,  # Office visit
    '99214': 2,
    '99215': 1,
    '99284': 1,  # ER visit
    '99285': 1,

    # Injections/Infusions
    '96374': 8,  # IV push
    '96375': 8,  # Sequential IV push
    '96360': 1,  # IV infusion first hour

    # Physical therapy
    '97110': 4,  # Therapeutic exercise
    '97140': 4,  # Manual therapy
}

# Common upcoding patterns
UPCODING_PATTERNS = {
    # E&M levels - check time/complexity requirements
    '99215': {'min_time': 40, 'description': 'Highest complexity - requires 40+ min or high MDM'},
    '99214': {'min_time': 30, 'description': 'Moderate complexity - requires 30+ min'},
    '99285': {'description': 'Highest ER level - life-threatening conditions only'},
}


class CodingAuditService:
    """
    Audit medical bills for coding errors and fraud.

    Checks for:
    1. NCCI Unbundling violations
    2. Duplicate charges
    3. MUE (impossible quantity) violations
    4. Upcoding patterns
    """

    def __init__(self, db: Session):
        self.db = db

    def audit_bill(self, line_items: List[BillLineItem]) -> CodingAuditResult:
        """
        Perform a comprehensive coding audit on bill line items.

        Args:
            line_items: List of bill line items to audit

        Returns:
            CodingAuditResult with all detected errors
        """
        errors = []
        notes = []

        # Run all checks
        errors.extend(self._check_ncci_bundles(line_items))
        errors.extend(self._check_duplicates(line_items))
        errors.extend(self._check_mue_violations(line_items))
        errors.extend(self._check_upcoding(line_items))

        # Calculate totals
        total_disputed = sum(e.disputed_amount for e in errors)
        error_counts = defaultdict(int)
        for e in errors:
            error_counts[e.error_type] += 1

        # Generate recommendation
        if errors:
            if any(e.severity == 'critical' for e in errors):
                recommended_action = (
                    f"DEMAND IMMEDIATE CORRECTION of {len(errors)} coding errors. "
                    f"Total disputed amount: ${total_disputed:,.2f}. "
                    f"These charges violate CMS billing rules and must be removed."
                )
            else:
                recommended_action = (
                    f"REQUEST LINE ITEM REVIEW for {len(errors)} potential coding errors. "
                    f"Disputed amount: ${total_disputed:,.2f}."
                )
            notes.append("Send itemized dispute letter with specific CMS rule citations")
        else:
            recommended_action = "No coding errors detected. Proceed to price benchmarking."
            notes.append("Bill appears to follow proper coding guidelines")

        return CodingAuditResult(
            errors_found=errors,
            total_disputed_amount=total_disputed,
            error_count_by_type=dict(error_counts),
            recommended_action=recommended_action,
            audit_notes=notes,
        )

    def _check_ncci_bundles(self, items: List[BillLineItem]) -> List[CodingError]:
        """Check for NCCI unbundling violations."""
        errors = []
        codes_billed = {item.cpt_code: item for item in items}

        for column1_code, column2_codes in NCCI_BUNDLES.items():
            if column1_code in codes_billed:
                for column2_code in column2_codes:
                    if column2_code in codes_billed:
                        # Found unbundling violation
                        item1 = codes_billed[column1_code]
                        item2 = codes_billed[column2_code]

                        errors.append(CodingError(
                            error_type='unbundling',
                            severity='high',
                            line_items=[item1.line_number, item2.line_number],
                            description=(
                                f"NCCI Unbundling Violation: CPT {column2_code} ({item2.description}) "
                                f"is included in CPT {column1_code} ({item1.description}) "
                                f"and should not be billed separately."
                            ),
                            disputed_amount=item2.total_price,
                            cms_reference=f"NCCI Column 1/Column 2 Edit: {column1_code}/{column2_code}",
                            recommended_action=f"Remove charge for CPT {column2_code} (${item2.total_price:,.2f})",
                        ))

        return errors

    def _check_duplicates(self, items: List[BillLineItem]) -> List[CodingError]:
        """Check for duplicate charges on the same day."""
        errors = []

        # Group by code and date
        code_date_groups = defaultdict(list)
        for item in items:
            key = (item.cpt_code, item.service_date)
            code_date_groups[key].append(item)

        for (code, service_date), group_items in code_date_groups.items():
            if len(group_items) > 1:
                # Check if these are truly duplicates (same code, same date, no modifier difference)
                same_modifier_items = defaultdict(list)
                for item in group_items:
                    same_modifier_items[item.modifier].append(item)

                for modifier, mod_items in same_modifier_items.items():
                    if len(mod_items) > 1:
                        # Potential duplicate
                        total_duplicate_amount = sum(
                            item.total_price for item in mod_items[1:]
                        )

                        errors.append(CodingError(
                            error_type='duplicate',
                            severity='critical',
                            line_items=[item.line_number for item in mod_items],
                            description=(
                                f"Duplicate Charge: CPT {code} billed {len(mod_items)} times "
                                f"on {service_date.strftime('%m/%d/%Y')}. "
                                f"Same procedure billed multiple times on same date."
                            ),
                            disputed_amount=total_duplicate_amount,
                            cms_reference="CMS Duplicate Billing Rules",
                            recommended_action=(
                                f"Remove {len(mod_items) - 1} duplicate charge(s) "
                                f"(${total_duplicate_amount:,.2f})"
                            ),
                        ))

        return errors

    def _check_mue_violations(self, items: List[BillLineItem]) -> List[CodingError]:
        """Check for Medically Unlikely Edit violations."""
        errors = []

        # Group by code and date
        code_date_qty = defaultdict(lambda: {'qty': 0, 'items': []})
        for item in items:
            key = (item.cpt_code, item.service_date)
            code_date_qty[key]['qty'] += item.quantity
            code_date_qty[key]['items'].append(item)

        for (code, service_date), data in code_date_qty.items():
            if code in MUE_LIMITS:
                max_allowed = MUE_LIMITS[code]
                if data['qty'] > max_allowed:
                    # MUE violation
                    excess_qty = data['qty'] - max_allowed
                    # Estimate disputed amount (proportional)
                    total_amount = sum(item.total_price for item in data['items'])
                    disputed_amount = total_amount * Decimal(excess_qty / data['qty'])

                    errors.append(CodingError(
                        error_type='mue_violation',
                        severity='critical',
                        line_items=[item.line_number for item in data['items']],
                        description=(
                            f"Medically Unlikely Edit Violation: CPT {code} billed {data['qty']} units, "
                            f"but CMS allows maximum {max_allowed} units per day. "
                            f"This is medically impossible or indicates a billing error."
                        ),
                        disputed_amount=disputed_amount,
                        cms_reference=f"CMS MUE Limit for {code}: {max_allowed} units/day",
                        recommended_action=(
                            f"Reduce quantity to {max_allowed} or provide documentation "
                            f"(${disputed_amount:,.2f} disputed)"
                        ),
                    ))

        return errors

    def _check_upcoding(self, items: List[BillLineItem]) -> List[CodingError]:
        """Check for potential upcoding patterns."""
        errors = []

        for item in items:
            if item.cpt_code in UPCODING_PATTERNS:
                pattern = UPCODING_PATTERNS[item.cpt_code]

                # Flag high-level codes for review
                errors.append(CodingError(
                    error_type='upcoding',
                    severity='medium',
                    line_items=[item.line_number],
                    description=(
                        f"Potential Upcoding: CPT {item.cpt_code} ({item.description}) "
                        f"is a high-level code. {pattern.get('description', '')} "
                        f"Request documentation to verify this level was appropriate."
                    ),
                    disputed_amount=Decimal('0'),  # Can't calculate without comparison code
                    cms_reference="CMS E&M Documentation Guidelines",
                    recommended_action=(
                        f"Request medical records to verify {item.cpt_code} was appropriate"
                    ),
                ))

        return errors

    def generate_dispute_letter(
        self,
        patient_name: str,
        hospital_name: str,
        account_number: str,
        errors: List[CodingError],
        total_disputed: Decimal,
    ) -> str:
        """Generate a dispute letter for coding errors."""

        error_details = "\n\n".join([
            f"ERROR {i+1}: {error.error_type.upper()}\n"
            f"Line Items: {error.line_items}\n"
            f"Description: {error.description}\n"
            f"Disputed Amount: ${error.disputed_amount:,.2f}\n"
            f"CMS Reference: {error.cms_reference or 'N/A'}\n"
            f"Required Action: {error.recommended_action}"
            for i, error in enumerate(errors)
        ])

        letter = f"""
{date.today().strftime('%B %d, %Y')}

{hospital_name}
Patient Financial Services
Attn: Billing Dispute Department

RE: Formal Billing Dispute - Coding Errors
Patient Name: {patient_name}
Account Number: {account_number}
Total Disputed Amount: ${total_disputed:,.2f}

To Whom It May Concern:

I am writing to formally dispute the following charges on my account due to violations
of CMS billing guidelines and the National Correct Coding Initiative (NCCI).

After careful review of my itemized bill, I have identified {len(errors)} coding error(s)
that violate federal billing regulations:

{error_details}

LEGAL BASIS FOR DISPUTE:

These charges violate:
1. The National Correct Coding Initiative (NCCI) bundling requirements
2. CMS Medically Unlikely Edits (MUE) unit limitations
3. Medicare Claims Processing Manual, Chapter 23 - Fee Schedule Administration

Under these guidelines, the disputed charges are incorrect and must be removed or corrected.

REQUESTED ACTION:

1. Immediately remove or correct the disputed charges totaling ${total_disputed:,.2f}
2. Provide an updated itemized bill reflecting these corrections
3. Suspend any collection activity pending resolution

I reserve all rights under state and federal law, including the right to report
billing irregularities to the appropriate regulatory agencies.

Please respond within 30 days confirming correction of these billing errors.

Sincerely,

{patient_name}

CC: State Insurance Commissioner
    CMS Office of Inspector General (if applicable)
"""
        return letter.strip()


def quick_coding_audit(items_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Quick coding audit from raw item data.

    Args:
        items_data: List of dicts with keys:
            - cpt_code, description, quantity, unit_price, service_date
    """
    line_items = []
    for i, item in enumerate(items_data):
        line_items.append(BillLineItem(
            line_number=i + 1,
            cpt_code=item['cpt_code'],
            description=item.get('description', ''),
            quantity=item.get('quantity', 1),
            unit_price=Decimal(str(item.get('unit_price', 0))),
            total_price=Decimal(str(item.get('total_price', item.get('unit_price', 0)))),
            service_date=item.get('service_date', date.today()),
            modifier=item.get('modifier'),
        ))

    service = CodingAuditService(None)
    result = service.audit_bill(line_items)

    return {
        'errors_found': len(result.errors_found),
        'total_disputed': float(result.total_disputed_amount),
        'error_types': result.error_count_by_type,
        'recommended_action': result.recommended_action,
        'errors': [
            {
                'type': e.error_type,
                'severity': e.severity,
                'description': e.description,
                'disputed_amount': float(e.disputed_amount),
                'action': e.recommended_action,
            }
            for e in result.errors_found
        ],
    }
