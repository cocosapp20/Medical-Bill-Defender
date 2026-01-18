"""
Lump Sum Settlement Calculator (Filter 5: The Final Offer)

When all other strategies have been exhausted, calculate optimal
cash settlement offers that hospitals are likely to accept.

The psychology:
- Hospitals sell debt to collectors for 4-15 cents on the dollar
- A guaranteed cash payment today beats uncertain collection later
- Prompt pay discounts (10-40%) are industry standard
- Hardship settlements can reach 60-80% off

Reference: Healthcare Financial Management Association (HFMA) best practices
"""

import logging
from dataclasses import dataclass, field
from decimal import Decimal, ROUND_UP
from typing import Optional, List, Dict, Any
from datetime import date, timedelta
from enum import Enum

from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


class SettlementStrategy(Enum):
    """Type of settlement strategy to pursue."""
    PROMPT_PAY = "prompt_pay"           # Quick cash discount (10-30%)
    HARDSHIP = "hardship"               # Financial hardship (40-70% off)
    PAYMENT_PLAN = "payment_plan"       # Extended payments at reduced rate
    HYBRID = "hybrid"                   # Partial lump sum + payment plan
    CHARITY_FALLBACK = "charity_fallback"  # Reapply for charity with appeal


class PaymentCapacity(Enum):
    """Patient's ability to pay."""
    CAN_PAY_FULL = "can_pay_full"
    CAN_PAY_PARTIAL = "can_pay_partial"
    SEVERE_HARDSHIP = "severe_hardship"
    CANNOT_PAY = "cannot_pay"


@dataclass
class SettlementOption:
    """A potential settlement option."""
    strategy: SettlementStrategy
    offer_amount: Decimal
    discount_percent: float
    terms: str
    likelihood_accepted: str  # high, medium, low
    pros: List[str]
    cons: List[str]
    script: str


@dataclass
class SettlementResult:
    """Result of settlement calculation."""
    original_amount: Decimal
    recommended_strategy: SettlementStrategy
    recommended_offer: Decimal
    recommended_discount_percent: float
    options: List[SettlementOption]
    payment_capacity: PaymentCapacity
    negotiation_letter: str
    talking_points: List[str]
    timing_advice: str


class LumpSumSettlementService:
    """
    Calculate optimal settlement offers for medical bills.

    Uses industry knowledge about:
    - Hospital collection costs (15-25% of billed amount)
    - Debt sale prices (4-15 cents on dollar)
    - Prompt pay discount norms (10-40%)
    - Hardship settlement ranges (40-80% off)
    """

    # Industry benchmarks
    COLLECTION_COST_RATE = Decimal('0.20')  # Hospitals spend ~20% to collect
    DEBT_SALE_RATE = Decimal('0.10')  # Debt sells for ~10 cents on dollar
    MIN_PROMPT_PAY_DISCOUNT = Decimal('0.10')  # 10% minimum
    MAX_PROMPT_PAY_DISCOUNT = Decimal('0.40')  # 40% maximum
    HARDSHIP_MIN_DISCOUNT = Decimal('0.40')  # 40% off
    HARDSHIP_MAX_DISCOUNT = Decimal('0.80')  # Up to 80% off

    def __init__(self, db: Session):
        self.db = db

    def calculate_settlement(
        self,
        bill_amount: Decimal,
        annual_income: Optional[Decimal] = None,
        household_size: int = 1,
        monthly_expenses: Optional[Decimal] = None,
        liquid_assets: Optional[Decimal] = None,
        other_medical_debt: Optional[Decimal] = None,
        bill_age_days: int = 0,
        fair_market_price: Optional[Decimal] = None,
        has_insurance: bool = True,
        collection_status: str = 'current',  # current, delinquent, collections
    ) -> SettlementResult:
        """
        Calculate optimal settlement options.

        Args:
            bill_amount: Total amount owed
            annual_income: Gross annual household income
            household_size: Number of people in household
            monthly_expenses: Total monthly expenses
            liquid_assets: Cash, savings, available credit
            other_medical_debt: Other medical bills owed
            bill_age_days: How old is this bill
            fair_market_price: Fair price from benchmarking (if calculated)
            has_insurance: Does patient have insurance
            collection_status: Current payment status

        Returns:
            SettlementResult with options and recommendations
        """
        # Determine payment capacity
        capacity = self._assess_payment_capacity(
            bill_amount, annual_income, household_size,
            monthly_expenses, liquid_assets, other_medical_debt
        )

        # Calculate base offer amounts
        prompt_pay_offer = self._calculate_prompt_pay_offer(
            bill_amount, fair_market_price, bill_age_days
        )
        hardship_offer = self._calculate_hardship_offer(
            bill_amount, capacity, annual_income, household_size
        )
        payment_plan_offer = self._calculate_payment_plan_offer(
            bill_amount, capacity, liquid_assets
        )

        # Build settlement options
        options = []

        # Option 1: Prompt Pay (if they can afford it)
        if capacity in [PaymentCapacity.CAN_PAY_FULL, PaymentCapacity.CAN_PAY_PARTIAL]:
            options.append(self._build_prompt_pay_option(
                bill_amount, prompt_pay_offer, bill_age_days
            ))

        # Option 2: Hardship Settlement
        if capacity in [PaymentCapacity.CAN_PAY_PARTIAL, PaymentCapacity.SEVERE_HARDSHIP]:
            options.append(self._build_hardship_option(
                bill_amount, hardship_offer, capacity
            ))

        # Option 3: Payment Plan
        options.append(self._build_payment_plan_option(
            bill_amount, payment_plan_offer, capacity
        ))

        # Option 4: Hybrid (partial lump sum + plan)
        if capacity == PaymentCapacity.CAN_PAY_PARTIAL:
            options.append(self._build_hybrid_option(
                bill_amount, liquid_assets, capacity
            ))

        # Select recommended strategy
        recommended = self._select_best_option(options, capacity, collection_status)

        # Generate letter and talking points
        letter = self._generate_settlement_letter(
            bill_amount, recommended, capacity
        )
        talking_points = self._generate_talking_points(
            bill_amount, recommended, capacity, collection_status
        )
        timing_advice = self._get_timing_advice(bill_age_days, collection_status)

        return SettlementResult(
            original_amount=bill_amount,
            recommended_strategy=recommended.strategy,
            recommended_offer=recommended.offer_amount,
            recommended_discount_percent=recommended.discount_percent,
            options=options,
            payment_capacity=capacity,
            negotiation_letter=letter,
            talking_points=talking_points,
            timing_advice=timing_advice,
        )

    def _assess_payment_capacity(
        self,
        bill_amount: Decimal,
        annual_income: Optional[Decimal],
        household_size: int,
        monthly_expenses: Optional[Decimal],
        liquid_assets: Optional[Decimal],
        other_medical_debt: Optional[Decimal],
    ) -> PaymentCapacity:
        """Assess patient's ability to pay."""
        if annual_income is None:
            # Without income data, assume partial capacity
            return PaymentCapacity.CAN_PAY_PARTIAL

        # Calculate disposable income
        monthly_income = annual_income / 12
        disposable = monthly_income - (monthly_expenses or monthly_income * Decimal('0.7'))

        # Factor in other debt
        total_debt = bill_amount + (other_medical_debt or Decimal('0'))

        # Time to pay off at current disposable income
        if disposable <= 0:
            return PaymentCapacity.CANNOT_PAY

        months_to_pay = total_debt / disposable

        # Consider liquid assets
        can_pay_now = (liquid_assets or Decimal('0')) >= bill_amount

        if can_pay_now:
            return PaymentCapacity.CAN_PAY_FULL
        elif months_to_pay <= 12:
            return PaymentCapacity.CAN_PAY_PARTIAL
        elif months_to_pay <= 36:
            return PaymentCapacity.SEVERE_HARDSHIP
        else:
            return PaymentCapacity.CANNOT_PAY

    def _calculate_prompt_pay_offer(
        self,
        bill_amount: Decimal,
        fair_market_price: Optional[Decimal],
        bill_age_days: int,
    ) -> Decimal:
        """Calculate prompt pay settlement offer."""
        # Start with fair market price if available
        if fair_market_price and fair_market_price < bill_amount:
            base = fair_market_price
        else:
            # Apply standard prompt pay discount
            base = bill_amount * (1 - self.MIN_PROMPT_PAY_DISCOUNT)

        # Increase discount for older bills (hospitals more motivated)
        if bill_age_days > 90:
            age_discount = min(Decimal('0.10'), Decimal(str(bill_age_days / 900)))
            base = base * (1 - age_discount)

        return base.quantize(Decimal('0.01'))

    def _calculate_hardship_offer(
        self,
        bill_amount: Decimal,
        capacity: PaymentCapacity,
        annual_income: Optional[Decimal],
        household_size: int,
    ) -> Decimal:
        """Calculate hardship settlement offer."""
        # Deeper discounts for more severe hardship
        if capacity == PaymentCapacity.CANNOT_PAY:
            discount = self.HARDSHIP_MAX_DISCOUNT
        elif capacity == PaymentCapacity.SEVERE_HARDSHIP:
            discount = Decimal('0.65')
        else:
            discount = self.HARDSHIP_MIN_DISCOUNT

        # Additional discount for low income
        if annual_income:
            from app.services.charity_care import FEDERAL_POVERTY_LEVELS_2024, FPL_PER_ADDITIONAL_PERSON

            if household_size <= 8:
                fpl = FEDERAL_POVERTY_LEVELS_2024.get(household_size, 31200)
            else:
                fpl = FEDERAL_POVERTY_LEVELS_2024[8] + (household_size - 8) * FPL_PER_ADDITIONAL_PERSON

            fpl_pct = float(annual_income) / fpl * 100

            if fpl_pct < 200:
                discount = max(discount, Decimal('0.70'))
            elif fpl_pct < 300:
                discount = max(discount, Decimal('0.60'))

        offer = bill_amount * (1 - discount)
        return offer.quantize(Decimal('0.01'))

    def _calculate_payment_plan_offer(
        self,
        bill_amount: Decimal,
        capacity: PaymentCapacity,
        liquid_assets: Optional[Decimal],
    ) -> Decimal:
        """Calculate payment plan terms."""
        # Payment plans often get 10-20% discount
        discount = Decimal('0.15')

        if capacity in [PaymentCapacity.SEVERE_HARDSHIP, PaymentCapacity.CANNOT_PAY]:
            discount = Decimal('0.25')

        total = bill_amount * (1 - discount)
        return total.quantize(Decimal('0.01'))

    def _build_prompt_pay_option(
        self,
        bill_amount: Decimal,
        offer_amount: Decimal,
        bill_age_days: int,
    ) -> SettlementOption:
        """Build prompt pay settlement option."""
        discount = float((bill_amount - offer_amount) / bill_amount * 100)

        return SettlementOption(
            strategy=SettlementStrategy.PROMPT_PAY,
            offer_amount=offer_amount,
            discount_percent=discount,
            terms=f"One-time payment of ${offer_amount:,.2f} within 10 days",
            likelihood_accepted="high" if bill_age_days > 60 else "medium",
            pros=[
                "Quickest resolution",
                "Clears debt immediately",
                "No ongoing payments to track",
                "Hospitals prefer guaranteed cash",
            ],
            cons=[
                "Requires full payment upfront",
                "May not be affordable for everyone",
            ],
            script=(
                f"I'd like to settle this account today. I can offer ${offer_amount:,.2f} "
                f"as a one-time payment in full settlement. This saves you collection costs "
                f"and guarantees you payment today."
            ),
        )

    def _build_hardship_option(
        self,
        bill_amount: Decimal,
        offer_amount: Decimal,
        capacity: PaymentCapacity,
    ) -> SettlementOption:
        """Build hardship settlement option."""
        discount = float((bill_amount - offer_amount) / bill_amount * 100)

        severity = "severe" if capacity in [PaymentCapacity.SEVERE_HARDSHIP, PaymentCapacity.CANNOT_PAY] else "significant"

        return SettlementOption(
            strategy=SettlementStrategy.HARDSHIP,
            offer_amount=offer_amount,
            discount_percent=discount,
            terms=f"Hardship settlement of ${offer_amount:,.2f} (requires income documentation)",
            likelihood_accepted="medium",
            pros=[
                "Largest potential discount",
                "Based on actual ability to pay",
                "Hospitals have hardship programs",
                "May be better than sending to collections",
            ],
            cons=[
                "Requires documentation (pay stubs, tax returns)",
                "May take longer to process",
                "Hospital may counter-offer",
            ],
            script=(
                f"I'm experiencing {severity} financial hardship and cannot pay the full amount. "
                f"Based on my income and expenses, I can offer ${offer_amount:,.2f} as a full settlement. "
                f"I have documentation showing my financial situation. This is preferable to "
                f"the account going to collections where you'd receive far less."
            ),
        )

    def _build_payment_plan_option(
        self,
        bill_amount: Decimal,
        total_amount: Decimal,
        capacity: PaymentCapacity,
    ) -> SettlementOption:
        """Build payment plan option."""
        discount = float((bill_amount - total_amount) / bill_amount * 100)

        # Calculate monthly payment (12-36 months depending on capacity)
        if capacity in [PaymentCapacity.SEVERE_HARDSHIP, PaymentCapacity.CANNOT_PAY]:
            months = 36
        elif capacity == PaymentCapacity.CAN_PAY_PARTIAL:
            months = 24
        else:
            months = 12

        monthly = (total_amount / months).quantize(Decimal('0.01'), rounding=ROUND_UP)

        return SettlementOption(
            strategy=SettlementStrategy.PAYMENT_PLAN,
            offer_amount=total_amount,
            discount_percent=discount,
            terms=f"${monthly:,.2f}/month for {months} months (total ${total_amount:,.2f})",
            likelihood_accepted="high",
            pros=[
                "Most affordable monthly payments",
                "Spreads cost over time",
                "Often interest-free",
                "Keeps account in good standing",
            ],
            cons=[
                "Longer commitment",
                "Total paid may be higher than lump sum",
                "Must maintain payments",
            ],
            script=(
                f"I'd like to set up a payment plan. I can commit to ${monthly:,.2f} per month "
                f"for {months} months. Can we agree on this arrangement with a {discount:.0f}% "
                f"reduction for my commitment to pay?"
            ),
        )

    def _build_hybrid_option(
        self,
        bill_amount: Decimal,
        liquid_assets: Optional[Decimal],
        capacity: PaymentCapacity,
    ) -> SettlementOption:
        """Build hybrid lump sum + payment plan option."""
        # Use 50% of liquid assets as down payment
        down_payment = (liquid_assets or Decimal('0')) * Decimal('0.5')
        remaining = bill_amount * Decimal('0.70') - down_payment  # 30% discount on total
        remaining = max(Decimal('0'), remaining)

        monthly = (remaining / 12).quantize(Decimal('0.01'), rounding=ROUND_UP)
        total = down_payment + (monthly * 12)
        discount = float((bill_amount - total) / bill_amount * 100)

        return SettlementOption(
            strategy=SettlementStrategy.HYBRID,
            offer_amount=total,
            discount_percent=discount,
            terms=f"${down_payment:,.2f} down + ${monthly:,.2f}/month for 12 months",
            likelihood_accepted="high",
            pros=[
                "Shows good faith with immediate payment",
                "Manageable monthly amounts",
                "Good discount",
                "Balances upfront and ongoing",
            ],
            cons=[
                "Still requires some upfront cash",
                "Year-long commitment",
            ],
            script=(
                f"I can pay ${down_payment:,.2f} today as a good faith payment, "
                f"then ${monthly:,.2f} per month for the next 12 months. "
                f"This demonstrates my commitment while being realistic about my budget."
            ),
        )

    def _select_best_option(
        self,
        options: List[SettlementOption],
        capacity: PaymentCapacity,
        collection_status: str,
    ) -> SettlementOption:
        """Select the best settlement option."""
        if not options:
            # Fallback - shouldn't happen
            raise ValueError("No settlement options generated")

        # If can pay full, recommend prompt pay
        if capacity == PaymentCapacity.CAN_PAY_FULL:
            for opt in options:
                if opt.strategy == SettlementStrategy.PROMPT_PAY:
                    return opt

        # If severe hardship, recommend hardship settlement
        if capacity in [PaymentCapacity.SEVERE_HARDSHIP, PaymentCapacity.CANNOT_PAY]:
            for opt in options:
                if opt.strategy == SettlementStrategy.HARDSHIP:
                    return opt

        # If in collections, hospitals are motivated - push for bigger discount
        if collection_status == 'collections':
            for opt in options:
                if opt.strategy == SettlementStrategy.HARDSHIP:
                    return opt

        # Default to payment plan for partial capacity
        for opt in options:
            if opt.strategy == SettlementStrategy.PAYMENT_PLAN:
                return opt

        return options[0]

    def _generate_settlement_letter(
        self,
        bill_amount: Decimal,
        option: SettlementOption,
        capacity: PaymentCapacity,
    ) -> str:
        """Generate a settlement offer letter."""
        hardship_paragraph = ""
        if option.strategy in [SettlementStrategy.HARDSHIP, SettlementStrategy.HYBRID]:
            hardship_paragraph = """
I am currently experiencing financial hardship that significantly limits my ability
to pay this bill in full. I have carefully reviewed my income and expenses and
determined that the offer below represents the maximum I can realistically pay.

Enclosed you will find documentation of my financial situation, including:
- Recent pay stubs / proof of income
- Monthly expense summary
- Other outstanding medical obligations
"""

        letter = f"""
{date.today().strftime('%B %d, %Y')}

[Hospital Name]
Patient Financial Services
[Address]

RE: Settlement Offer
Account Number: [ACCOUNT NUMBER]
Original Balance: ${bill_amount:,.2f}

To Whom It May Concern:

I am writing regarding the above-referenced account. I would like to resolve this
matter and am prepared to make the following settlement offer:

SETTLEMENT OFFER: ${option.offer_amount:,.2f}
TERMS: {option.terms}
{hardship_paragraph}
This offer represents {100 - option.discount_percent:.0f}% of the original balance and would
provide you with guaranteed payment, eliminating the costs and uncertainty of
extended collection efforts.

Please consider the following:

1. Collection agencies typically purchase medical debt for 4-15 cents on the dollar
2. The cost of collection efforts (staff time, agencies, legal) often exceeds 20%
3. A settlement today provides certainty and saves administrative costs
4. I am offering good faith payment to resolve this matter completely

CONDITIONS OF SETTLEMENT:

If you accept this offer, I require:
1. Written confirmation that the account will be marked "Paid in Full" or "Settled"
2. Removal of any negative credit reporting related to this account
3. A paid receipt upon completion of payment

I request a written response within 30 days. If I do not hear from you, I will
assume this offer has been rejected and will pursue other options.

I look forward to resolving this matter.

Sincerely,

[YOUR NAME]
[YOUR ADDRESS]
[YOUR PHONE]

Enclosures: [List any financial documentation included]
"""
        return letter.strip()

    def _generate_talking_points(
        self,
        bill_amount: Decimal,
        option: SettlementOption,
        capacity: PaymentCapacity,
        collection_status: str,
    ) -> List[str]:
        """Generate negotiation talking points."""
        points = [
            f"Lead with your offer: '{option.script}'",
            "Emphasize this is a guaranteed payment today vs. uncertain collection",
        ]

        if capacity in [PaymentCapacity.SEVERE_HARDSHIP, PaymentCapacity.CANNOT_PAY]:
            points.extend([
                "Explain your financial hardship clearly and calmly",
                "Mention you've gathered documentation to support your situation",
                "Note that bankruptcy or non-payment would result in $0 recovery",
            ])

        if collection_status == 'delinquent':
            points.append("Remind them older accounts have higher collection costs")

        if collection_status == 'collections':
            points.extend([
                "Point out they've already written off much of this debt",
                "Note that collection agencies buy debt for 4-15 cents on dollar",
                "Your offer exceeds what they'd get from selling the debt",
            ])

        points.extend([
            "Be prepared to negotiate - your first offer may be countered",
            "Stay calm and professional throughout",
            "Get any agreement in writing before making payment",
            "If rejected, ask what amount WOULD be accepted",
        ])

        return points

    def _get_timing_advice(self, bill_age_days: int, collection_status: str) -> str:
        """Get advice on optimal timing for settlement."""
        if bill_age_days < 30:
            return (
                "EARLY STAGE: You have leverage. Request itemized bill and "
                "pricing documentation before negotiating. Don't rush."
            )
        elif bill_age_days < 90:
            return (
                "OPTIMAL WINDOW: Bill is aging but not in collections. "
                "Good time to settle - hospitals prefer resolution now."
            )
        elif bill_age_days < 180:
            return (
                "MOTIVATED SELLER: Account is aging. Hospital is likely "
                "motivated to settle rather than sell to collections."
            )
        elif collection_status == 'collections':
            return (
                "COLLECTIONS: Negotiate with the collection agency, not hospital. "
                "They paid pennies on the dollar - significant discounts possible."
            )
        else:
            return (
                "LATE STAGE: Account may be written off or sold soon. "
                "Make your offer now - hospital may accept low offers to avoid loss."
            )


def quick_settlement_calc(
    bill_amount: float,
    annual_income: Optional[float] = None,
    household_size: int = 1,
    can_pay_today: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Quick settlement calculation.

    Args:
        bill_amount: Total bill amount
        annual_income: Annual household income
        household_size: Number in household
        can_pay_today: Amount available to pay immediately
    """
    service = LumpSumSettlementService(None)
    result = service.calculate_settlement(
        bill_amount=Decimal(str(bill_amount)),
        annual_income=Decimal(str(annual_income)) if annual_income else None,
        household_size=household_size,
        liquid_assets=Decimal(str(can_pay_today)) if can_pay_today else None,
    )

    return {
        'original_amount': float(result.original_amount),
        'recommended_strategy': result.recommended_strategy.value,
        'recommended_offer': float(result.recommended_offer),
        'discount_percent': result.recommended_discount_percent,
        'payment_capacity': result.payment_capacity.value,
        'timing_advice': result.timing_advice,
        'options': [
            {
                'strategy': opt.strategy.value,
                'offer_amount': float(opt.offer_amount),
                'discount_percent': opt.discount_percent,
                'terms': opt.terms,
                'likelihood': opt.likelihood_accepted,
            }
            for opt in result.options
        ],
    }
