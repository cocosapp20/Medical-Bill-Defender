"""
Price Benchmarking Service (Filter 4: The Defender Core)

Compares hospital charges against fair market prices to identify overcharges.
Uses real hospital price transparency data to calculate fair prices.

The "Defender Math":
- Fair Price = Median of cash prices from comparable hospitals
- Overcharge = Billed Amount - Fair Price
- Negotiation Target = 150% of Fair Price (leaves room for negotiation)

Reference: CMS Hospital Price Transparency Rule (45 CFR 180)
"""

import logging
from dataclasses import dataclass, field
from decimal import Decimal
from typing import Optional, List, Dict, Any, Tuple
from datetime import date
from statistics import median, mean
from enum import Enum

from sqlalchemy import func, and_, or_
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


class PriceTier(Enum):
    """Classification of how a price compares to market."""
    FAIR = "fair"           # Within 150% of median
    HIGH = "high"           # 150-250% of median
    EXCESSIVE = "excessive"  # 250-400% of median
    PREDATORY = "predatory"  # Over 400% of median


@dataclass
class PriceComparison:
    """Price comparison for a single procedure."""
    cpt_code: str
    description: str
    billed_amount: Decimal
    fair_price: Decimal
    median_cash_price: Decimal
    min_price: Decimal
    max_price: Decimal
    price_tier: PriceTier
    overcharge_amount: Decimal
    overcharge_percent: float
    sample_size: int  # Number of hospitals used for comparison
    negotiation_target: Decimal
    sources: List[str]  # Hospital names used in comparison


@dataclass
class BenchmarkResult:
    """Result of price benchmarking analysis."""
    comparisons: List[PriceComparison]
    total_billed: Decimal
    total_fair_price: Decimal
    total_overcharge: Decimal
    average_overcharge_percent: float
    worst_overcharges: List[PriceComparison]  # Top 3 most overcharged items
    recommended_action: str
    negotiation_script: str
    supporting_data: Dict[str, Any]


class PriceBenchmarkService:
    """
    Benchmark hospital charges against fair market prices.

    Uses real price transparency data from:
    - Hospital cash prices (self-pay rates)
    - Negotiated insurance rates
    - Medicare rates (when available)
    """

    # Thresholds for price tier classification
    FAIR_THRESHOLD = 1.5      # Up to 150% of median = fair
    HIGH_THRESHOLD = 2.5      # Up to 250% of median = high
    EXCESSIVE_THRESHOLD = 4.0  # Up to 400% of median = excessive
    # Above 400% = predatory

    def __init__(self, db: Session):
        self.db = db

    def benchmark_bill(
        self,
        line_items: List[Dict[str, Any]],
        patient_zip: Optional[str] = None,
        radius_miles: int = 50,
        include_negotiated: bool = True,
    ) -> BenchmarkResult:
        """
        Benchmark all line items against fair market prices.

        Args:
            line_items: List of charges with cpt_code and amount
            patient_zip: Patient zip code for geographic comparison
            radius_miles: Search radius for comparable hospitals
            include_negotiated: Include negotiated rates in analysis

        Returns:
            BenchmarkResult with detailed price comparisons
        """
        comparisons = []
        total_billed = Decimal('0')
        total_fair = Decimal('0')

        for item in line_items:
            cpt_code = item.get('cpt_code', '')
            billed_amount = Decimal(str(item.get('amount', 0)))
            description = item.get('description', '')

            total_billed += billed_amount

            # Get market prices for this CPT code
            market_data = self._get_market_prices(
                cpt_code, patient_zip, radius_miles, include_negotiated
            )

            if market_data['sample_size'] > 0:
                comparison = self._create_comparison(
                    cpt_code, description, billed_amount, market_data
                )
                comparisons.append(comparison)
                total_fair += comparison.fair_price
            else:
                # No market data available - use estimate
                comparison = self._create_estimate_comparison(
                    cpt_code, description, billed_amount
                )
                comparisons.append(comparison)
                total_fair += comparison.fair_price

        # Calculate totals
        total_overcharge = total_billed - total_fair
        avg_overcharge_pct = (
            float((total_overcharge / total_fair) * 100)
            if total_fair > 0 else 0.0
        )

        # Get worst overcharges
        worst = sorted(
            [c for c in comparisons if c.overcharge_percent > 0],
            key=lambda x: x.overcharge_percent,
            reverse=True
        )[:3]

        # Generate recommendation and script
        recommended_action = self._generate_recommendation(
            total_billed, total_fair, total_overcharge, avg_overcharge_pct
        )
        negotiation_script = self._generate_negotiation_script(
            total_billed, total_fair, worst, comparisons
        )

        return BenchmarkResult(
            comparisons=comparisons,
            total_billed=total_billed,
            total_fair_price=total_fair,
            total_overcharge=total_overcharge,
            average_overcharge_percent=avg_overcharge_pct,
            worst_overcharges=worst,
            recommended_action=recommended_action,
            negotiation_script=negotiation_script,
            supporting_data={
                'hospitals_compared': self._get_unique_sources(comparisons),
                'data_coverage': len([c for c in comparisons if c.sample_size > 0]) / len(comparisons) if comparisons else 0,
                'zip_code_used': patient_zip,
                'radius_miles': radius_miles,
            },
        )

    def _get_market_prices(
        self,
        cpt_code: str,
        patient_zip: Optional[str],
        radius_miles: int,
        include_negotiated: bool,
    ) -> Dict[str, Any]:
        """Get market price data for a CPT code."""
        from app.db.models import CashPrice, NegotiatedRate, Hospital, ProcedureCode

        prices = []
        sources = []

        # Get cash prices
        cash_query = (
            self.db.query(CashPrice, Hospital.name)
            .join(Hospital, CashPrice.hospital_id == Hospital.id)
            .join(ProcedureCode, CashPrice.procedure_code_id == ProcedureCode.id)
            .filter(ProcedureCode.code == cpt_code)
            .filter(CashPrice.price > 0)
        )

        # TODO: Add geographic filtering based on patient_zip and radius_miles
        # For now, use all available data

        cash_results = cash_query.all()
        for cash_price, hospital_name in cash_results:
            prices.append(float(cash_price.price))
            if hospital_name not in sources:
                sources.append(hospital_name)

        # Get negotiated rates if requested
        if include_negotiated:
            neg_query = (
                self.db.query(NegotiatedRate, Hospital.name)
                .join(Hospital, NegotiatedRate.hospital_id == Hospital.id)
                .join(ProcedureCode, NegotiatedRate.procedure_code_id == ProcedureCode.id)
                .filter(ProcedureCode.code == cpt_code)
                .filter(NegotiatedRate.negotiated_rate > 0)
            )

            neg_results = neg_query.all()
            for neg_rate, hospital_name in neg_results:
                prices.append(float(neg_rate.negotiated_rate))
                if hospital_name not in sources:
                    sources.append(hospital_name)

        if not prices:
            return {
                'median': 0,
                'mean': 0,
                'min': 0,
                'max': 0,
                'sample_size': 0,
                'sources': [],
            }

        return {
            'median': median(prices),
            'mean': mean(prices),
            'min': min(prices),
            'max': max(prices),
            'sample_size': len(prices),
            'sources': sources[:10],  # Limit to 10 source names
        }

    def _create_comparison(
        self,
        cpt_code: str,
        description: str,
        billed_amount: Decimal,
        market_data: Dict[str, Any],
    ) -> PriceComparison:
        """Create a price comparison from market data."""
        median_price = Decimal(str(market_data['median']))
        fair_price = median_price  # Fair = median of market

        # Calculate overcharge
        overcharge = billed_amount - fair_price
        overcharge_pct = float((billed_amount / fair_price - 1) * 100) if fair_price > 0 else 0

        # Determine price tier
        ratio = float(billed_amount / fair_price) if fair_price > 0 else 1
        if ratio <= self.FAIR_THRESHOLD:
            tier = PriceTier.FAIR
        elif ratio <= self.HIGH_THRESHOLD:
            tier = PriceTier.HIGH
        elif ratio <= self.EXCESSIVE_THRESHOLD:
            tier = PriceTier.EXCESSIVE
        else:
            tier = PriceTier.PREDATORY

        # Negotiation target = 150% of fair price (reasonable margin)
        negotiation_target = fair_price * Decimal('1.5')

        return PriceComparison(
            cpt_code=cpt_code,
            description=description,
            billed_amount=billed_amount,
            fair_price=fair_price,
            median_cash_price=median_price,
            min_price=Decimal(str(market_data['min'])),
            max_price=Decimal(str(market_data['max'])),
            price_tier=tier,
            overcharge_amount=max(Decimal('0'), overcharge),
            overcharge_percent=max(0.0, overcharge_pct),
            sample_size=market_data['sample_size'],
            negotiation_target=negotiation_target,
            sources=market_data['sources'],
        )

    def _create_estimate_comparison(
        self,
        cpt_code: str,
        description: str,
        billed_amount: Decimal,
    ) -> PriceComparison:
        """Create an estimated comparison when no market data available."""
        # Use general hospital markup estimates (300-500% is common)
        # Estimate fair price as 30% of billed (inverse of 333% markup)
        estimated_fair = billed_amount * Decimal('0.30')

        return PriceComparison(
            cpt_code=cpt_code,
            description=description,
            billed_amount=billed_amount,
            fair_price=estimated_fair,
            median_cash_price=Decimal('0'),
            min_price=Decimal('0'),
            max_price=Decimal('0'),
            price_tier=PriceTier.HIGH,  # Assume high since we're estimating
            overcharge_amount=billed_amount - estimated_fair,
            overcharge_percent=233.0,  # 333% markup = 233% overcharge
            sample_size=0,
            negotiation_target=estimated_fair * Decimal('1.5'),
            sources=['Estimated - no market data'],
        )

    def _generate_recommendation(
        self,
        total_billed: Decimal,
        total_fair: Decimal,
        total_overcharge: Decimal,
        avg_overcharge_pct: float,
    ) -> str:
        """Generate recommendation based on price analysis."""
        if avg_overcharge_pct < 50:
            return (
                f"PRICES WITHIN NORMAL RANGE. "
                f"Your bill of ${total_billed:,.2f} is close to fair market rates. "
                f"Still request itemized bill and check for errors."
            )
        elif avg_overcharge_pct < 150:
            return (
                f"MODERATE OVERCHARGING DETECTED. "
                f"You are being charged ${total_overcharge:,.2f} ({avg_overcharge_pct:.0f}%) above fair market rates. "
                f"Negotiate down to ${total_fair * Decimal('1.25'):,.2f}."
            )
        elif avg_overcharge_pct < 300:
            return (
                f"SIGNIFICANT OVERCHARGING. "
                f"You are being charged ${total_overcharge:,.2f} ({avg_overcharge_pct:.0f}%) above fair prices. "
                f"DEMAND price reduction to ${total_fair * Decimal('1.5'):,.2f} or fair cash price."
            )
        else:
            return (
                f"PREDATORY PRICING DETECTED. "
                f"You are being charged ${total_overcharge:,.2f} ({avg_overcharge_pct:.0f}%) above fair market. "
                f"This may violate price gouging laws. DEMAND reduction to ${total_fair:,.2f}."
            )

    def _generate_negotiation_script(
        self,
        total_billed: Decimal,
        total_fair: Decimal,
        worst_items: List[PriceComparison],
        all_items: List[PriceComparison],
    ) -> str:
        """Generate a negotiation script with specific talking points."""
        # Calculate a reasonable offer (fair price + 25%)
        initial_offer = total_fair * Decimal('1.25')
        final_offer = total_fair * Decimal('1.5')

        worst_examples = ""
        for item in worst_items:
            if item.sample_size > 0:
                worst_examples += (
                    f"- {item.description} (CPT {item.cpt_code}): "
                    f"You charged ${item.billed_amount:,.2f}, but the median price "
                    f"at {item.sample_size} area hospitals is ${item.median_cash_price:,.2f}. "
                    f"That's a {item.overcharge_percent:.0f}% markup.\n"
                )

        script = f"""
NEGOTIATION SCRIPT
==================

OPENING:
"I've received my itemized bill totaling ${total_billed:,.2f}. I've done research using
hospital price transparency data required by federal law, and I've found significant
discrepancies between your charges and fair market rates."

KEY TALKING POINTS:

1. "Under the CMS Hospital Price Transparency Rule, hospitals must publish their prices.
   I've compared your charges to the published cash prices at comparable hospitals."

2. "Based on my research, the fair market value of these services is approximately
   ${total_fair:,.2f}, which means I'm being overcharged by ${total_billed - total_fair:,.2f}."

SPECIFIC EXAMPLES TO CITE:
{worst_examples if worst_examples else "- Your overall charges are significantly above market rates."}

NEGOTIATION STRATEGY:

1. Initial offer: ${initial_offer:,.2f} (Fair price + 25%)
   "I'm prepared to pay ${initial_offer:,.2f} today, which is above the median cash price
   at area hospitals and represents a fair payment."

2. If rejected, cite competition:
   "I've found that [Hospital Name] charges ${total_fair:,.2f} for these same services.
   I'm asking you to match their fair market pricing."

3. Final offer: ${final_offer:,.2f} (Fair price + 50%)
   "My final offer is ${final_offer:,.2f}. This is 50% above the market median and
   represents a generous payment. Beyond this, I'll pursue formal dispute channels."

4. If still rejected:
   "I'll be filing a formal dispute and contacting my state's Attorney General office
   regarding potential price gouging. I'll also be leaving reviews about this billing
   experience and sharing the price comparison data publicly."

CLOSING:
"I want to resolve this fairly. ${initial_offer:,.2f} to ${final_offer:,.2f} is a
reasonable range based on actual market data. Can we agree on a fair amount today?"
"""
        return script.strip()

    def _get_unique_sources(self, comparisons: List[PriceComparison]) -> List[str]:
        """Get unique hospital sources from comparisons."""
        sources = set()
        for comp in comparisons:
            for source in comp.sources:
                if source != 'Estimated - no market data':
                    sources.add(source)
        return list(sources)[:20]

    def get_procedure_price_range(
        self,
        cpt_code: str,
        patient_zip: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Get price range for a specific procedure code."""
        market_data = self._get_market_prices(
            cpt_code, patient_zip, radius_miles=100, include_negotiated=True
        )

        if market_data['sample_size'] == 0:
            return {
                'found': False,
                'cpt_code': cpt_code,
                'message': 'No price data available for this procedure',
            }

        return {
            'found': True,
            'cpt_code': cpt_code,
            'median_price': market_data['median'],
            'min_price': market_data['min'],
            'max_price': market_data['max'],
            'fair_price_range': {
                'low': market_data['median'] * 0.8,
                'high': market_data['median'] * 1.5,
            },
            'sample_size': market_data['sample_size'],
            'sources': market_data['sources'],
        }


def quick_benchmark(
    db: Session,
    charges: List[Dict[str, Any]],
    patient_zip: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Quick price benchmark check.

    Args:
        db: Database session
        charges: List of {cpt_code, amount, description}
        patient_zip: Optional patient zip code
    """
    service = PriceBenchmarkService(db)
    result = service.benchmark_bill(charges, patient_zip)

    return {
        'total_billed': float(result.total_billed),
        'total_fair_price': float(result.total_fair_price),
        'total_overcharge': float(result.total_overcharge),
        'average_overcharge_percent': result.average_overcharge_percent,
        'recommended_action': result.recommended_action,
        'worst_overcharges': [
            {
                'cpt_code': c.cpt_code,
                'description': c.description,
                'billed': float(c.billed_amount),
                'fair_price': float(c.fair_price),
                'overcharge_percent': c.overcharge_percent,
            }
            for c in result.worst_overcharges
        ],
        'comparisons_count': len(result.comparisons),
        'data_coverage': result.supporting_data['data_coverage'],
    }
