"""
Charity Care Eligibility Checker (Filter 1: The Poverty Shield)

Non-profit hospitals are legally required (IRS Section 501(r)) to provide
financial assistance to low-income patients. This service checks eligibility
and generates charity care applications.

Reference: https://www.irs.gov/charities-non-profits/section-501r-requirements
"""

import logging
from dataclasses import dataclass
from decimal import Decimal
from typing import Optional, Dict, Any
from datetime import date

from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


# 2024 Federal Poverty Guidelines (48 contiguous states)
# Source: https://aspe.hhs.gov/poverty-guidelines
FEDERAL_POVERTY_LEVELS_2024 = {
    1: 15060,
    2: 20440,
    3: 25820,
    4: 31200,
    5: 36580,
    6: 41960,
    7: 47340,
    8: 52720,
}

# Additional amount for each person over 8
FPL_PER_ADDITIONAL_PERSON = 5380


@dataclass
class CharityCareResult:
    """Result of charity care eligibility check."""
    eligible: bool
    fpl_percentage: float  # e.g., 150 means 150% of FPL
    recommended_action: str
    estimated_discount: Optional[float]  # 0.0 to 1.0
    hospital_policy_url: Optional[str]
    required_documents: list[str]
    application_deadline_days: int
    notes: list[str]


class CharityCareService:
    """
    Check eligibility for hospital financial assistance programs.

    Most non-profit hospitals offer:
    - 100% forgiveness for patients under 200% FPL
    - Sliding scale discounts for patients 200-400% FPL
    """

    # Common hospital charity care thresholds
    FULL_CHARITY_THRESHOLD = 200  # 100% forgiveness under 200% FPL
    PARTIAL_CHARITY_THRESHOLD = 400  # Sliding scale up to 400% FPL

    def __init__(self, db: Session):
        self.db = db

    def get_federal_poverty_level(self, household_size: int) -> Decimal:
        """Get the Federal Poverty Level for a household size."""
        if household_size <= 0:
            household_size = 1

        if household_size <= 8:
            return Decimal(FEDERAL_POVERTY_LEVELS_2024[household_size])
        else:
            # For households larger than 8
            base = FEDERAL_POVERTY_LEVELS_2024[8]
            additional = (household_size - 8) * FPL_PER_ADDITIONAL_PERSON
            return Decimal(base + additional)

    def calculate_fpl_percentage(
        self,
        annual_income: Decimal,
        household_size: int
    ) -> float:
        """Calculate what percentage of FPL the household income represents."""
        fpl = self.get_federal_poverty_level(household_size)
        if fpl == 0:
            return 0.0
        return float((annual_income / fpl) * 100)

    def check_eligibility(
        self,
        annual_income: Decimal,
        household_size: int,
        hospital_name: Optional[str] = None,
        hospital_is_nonprofit: bool = True,
        state: Optional[str] = None,
    ) -> CharityCareResult:
        """
        Check if patient is eligible for charity care.

        Args:
            annual_income: Gross annual household income
            household_size: Number of people in household
            hospital_name: Name of the hospital (for policy lookup)
            hospital_is_nonprofit: Whether hospital is 501(c)(3)
            state: State code for state-specific rules

        Returns:
            CharityCareResult with eligibility details
        """
        fpl_pct = self.calculate_fpl_percentage(annual_income, household_size)

        notes = []
        required_docs = [
            "Completed Financial Assistance Application",
            "Proof of income (pay stubs, tax return, or unemployment letter)",
            "Proof of household size (tax return or utility bill)",
            "Copy of medical bill",
        ]

        # Check for full charity care eligibility
        if fpl_pct < self.FULL_CHARITY_THRESHOLD:
            eligible = True
            estimated_discount = 1.0  # 100% forgiveness

            if fpl_pct < 100:
                recommended_action = (
                    f"DEMAND 100% CHARITY WRITE-OFF. "
                    f"Your income ({fpl_pct:.0f}% FPL) qualifies for FULL debt forgiveness. "
                    f"Non-profit hospitals are LEGALLY REQUIRED to forgive this debt under IRS 501(r)."
                )
                notes.append("Extremely strong case - income is below poverty level")
            else:
                recommended_action = (
                    f"REQUEST 100% CHARITY CARE. "
                    f"At {fpl_pct:.0f}% of Federal Poverty Level, you qualify for full financial assistance. "
                    f"Most hospitals automatically approve applications under 200% FPL."
                )

            notes.append("Do NOT negotiate or offer payment - apply for forgiveness first")
            notes.append("Hospital must process application within 240 days of first bill")

        # Check for partial charity care eligibility
        elif fpl_pct < self.PARTIAL_CHARITY_THRESHOLD:
            eligible = True
            # Sliding scale: 200% FPL = 100% discount, 400% FPL = 0% discount
            discount_factor = (self.PARTIAL_CHARITY_THRESHOLD - fpl_pct) / (
                self.PARTIAL_CHARITY_THRESHOLD - self.FULL_CHARITY_THRESHOLD
            )
            estimated_discount = max(0.0, min(1.0, discount_factor))

            recommended_action = (
                f"APPLY FOR SLIDING SCALE DISCOUNT. "
                f"At {fpl_pct:.0f}% FPL, you qualify for approximately "
                f"{estimated_discount * 100:.0f}% reduction. "
                f"This could reduce your bill significantly."
            )
            notes.append("Many hospitals offer payment plans for remaining balance")

        else:
            eligible = False
            estimated_discount = 0.0
            recommended_action = (
                f"CHARITY CARE UNLIKELY. "
                f"At {fpl_pct:.0f}% FPL, you exceed typical charity care thresholds. "
                f"Proceed to price negotiation strategies."
            )
            notes.append("Some hospitals have higher thresholds - still worth checking their policy")
            notes.append("Consider applying anyway if you have high medical debt or recent job loss")
            required_docs = []  # Don't need docs if not applying

        # Add state-specific notes
        if state:
            state_notes = self._get_state_specific_notes(state, fpl_pct)
            notes.extend(state_notes)

        # Non-profit check
        if not hospital_is_nonprofit:
            notes.append(
                "WARNING: This may be a for-profit hospital. "
                "They are NOT legally required to offer charity care, "
                "but many still have financial assistance programs."
            )

        return CharityCareResult(
            eligible=eligible,
            fpl_percentage=fpl_pct,
            recommended_action=recommended_action,
            estimated_discount=estimated_discount,
            hospital_policy_url=None,  # Would need hospital-specific lookup
            required_documents=required_docs,
            application_deadline_days=240,  # IRS requirement
            notes=notes,
        )

    def _get_state_specific_notes(self, state: str, fpl_pct: float) -> list[str]:
        """Get state-specific charity care notes."""
        notes = []

        # States with strong charity care laws
        strong_states = {
            'CA': "California: Hospitals must offer charity care up to 400% FPL",
            'IL': "Illinois: Requires charity care for uninsured patients under 200% FPL",
            'NJ': "New Jersey: Charity care available up to 500% FPL with copays",
            'NY': "New York: Financial assistance required up to 300% FPL",
            'WA': "Washington: Charity care required up to 300% FPL",
            'MD': "Maryland: Strong financial assistance requirements for all hospitals",
        }

        if state.upper() in strong_states:
            notes.append(strong_states[state.upper()])

        return notes

    def generate_charity_care_letter(
        self,
        patient_name: str,
        hospital_name: str,
        account_number: str,
        bill_amount: Decimal,
        annual_income: Decimal,
        household_size: int,
    ) -> str:
        """Generate a charity care application cover letter."""
        fpl_pct = self.calculate_fpl_percentage(annual_income, household_size)
        fpl = self.get_federal_poverty_level(household_size)

        letter = f"""
{date.today().strftime('%B %d, %Y')}

{hospital_name}
Financial Assistance Department

RE: Financial Assistance Application
Patient Name: {patient_name}
Account Number: {account_number}
Bill Amount: ${bill_amount:,.2f}

To Whom It May Concern:

I am writing to formally request financial assistance for the above-referenced account
pursuant to your hospital's Financial Assistance Policy and IRS Section 501(r) requirements.

HOUSEHOLD FINANCIAL INFORMATION:
- Annual Household Income: ${annual_income:,.2f}
- Household Size: {household_size} persons
- Federal Poverty Level for my household: ${fpl:,.2f}
- My income as percentage of FPL: {fpl_pct:.1f}%

Based on the Federal Poverty Guidelines, my household income is {fpl_pct:.1f}% of the
Federal Poverty Level. I respectfully request that you review my application for
{"full charity care write-off" if fpl_pct < 200 else "financial assistance"}
in accordance with your published Financial Assistance Policy.

I have enclosed the following documentation:
1. Completed Financial Assistance Application (attached)
2. Proof of income (pay stubs / tax return / unemployment documentation)
3. Proof of household size
4. Copy of the bill in question

As a 501(c)(3) tax-exempt organization, your hospital is required under IRS regulations
to make reasonable efforts to determine whether I am eligible for financial assistance
before pursuing collection actions.

I request that you:
1. Suspend any collection activity while this application is under review
2. Process this application within the required timeframe
3. Notify me in writing of your determination

Please contact me if you require any additional information.

Sincerely,

{patient_name}

Enclosures: Financial Assistance Application, Income Documentation, Bill Copy
"""
        return letter.strip()


# Convenience function for quick eligibility check
def check_charity_eligibility(
    db: Session,
    annual_income: float,
    household_size: int,
    hospital_is_nonprofit: bool = True,
) -> Dict[str, Any]:
    """Quick charity care eligibility check."""
    service = CharityCareService(db)
    result = service.check_eligibility(
        annual_income=Decimal(str(annual_income)),
        household_size=household_size,
        hospital_is_nonprofit=hospital_is_nonprofit,
    )

    return {
        'eligible': result.eligible,
        'fpl_percentage': result.fpl_percentage,
        'recommended_action': result.recommended_action,
        'estimated_discount': result.estimated_discount,
        'required_documents': result.required_documents,
        'notes': result.notes,
    }
