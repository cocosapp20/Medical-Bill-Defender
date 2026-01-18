"""
Economy Tasks - Economic Indicator Updates

These tasks fetch and update economic indicators:
1. FRED API for unemployment, medical CPI
2. Calculate recession signals for pricing adjustments

Queue: scheduled (runs daily via Celery Beat)
"""

import logging
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import Optional, Dict, Any

import httpx

from celery import shared_task

from app.db.database import SessionLocal
from app.db.models import EconomicIndicator

logger = logging.getLogger(__name__)


# FRED Series IDs
FRED_SERIES = {
    "UNRATE": {
        "name": "Unemployment Rate",
        "description": "Civilian Unemployment Rate, Seasonally Adjusted",
    },
    "CPIMEDSL": {
        "name": "Medical Care CPI",
        "description": "Consumer Price Index for Medical Care, Seasonally Adjusted",
    },
    "CUSR0000SAM": {
        "name": "Medical Care Services CPI",
        "description": "CPI for Medical Care Services",
    },
    "HOUST": {
        "name": "Housing Starts",
        "description": "Housing Starts: Total New Privately Owned",
    },
    "UNRATENSA": {
        "name": "Unemployment Rate (Non-Seasonally Adjusted)",
        "description": "Civilian Unemployment Rate",
    },
}


@shared_task(bind=True, max_retries=3, default_retry_delay=3600)
def update_economic_indicators(self, series_ids: Optional[list] = None):
    """
    Update economic indicators from FRED API.

    Runs daily via Celery Beat.

    Args:
        series_ids: Optional list of specific series to update (default: all)

    Returns:
        dict with update results
    """
    db = SessionLocal()
    try:
        logger.info("Updating economic indicators from FRED")

        from app.config import get_settings
        settings = get_settings()

        # FRED API key (get from environment)
        api_key = getattr(settings, "fred_api_key", None)

        if not api_key:
            logger.warning("No FRED API key configured - using mock data")
            return _update_with_mock_data(db)

        series_to_update = series_ids or list(FRED_SERIES.keys())
        results = {
            "updated": 0,
            "errors": 0,
            "series": [],
        }

        for series_id in series_to_update:
            try:
                data = _fetch_fred_series(api_key, series_id)

                if data:
                    _store_indicator(db, series_id, data)
                    results["updated"] += 1
                    results["series"].append({
                        "id": series_id,
                        "value": data.get("value"),
                        "date": str(data.get("date")),
                    })

            except Exception as e:
                logger.error(f"Failed to update {series_id}: {e}")
                results["errors"] += 1

        db.commit()

        # Calculate economic signals
        _calculate_economic_signals(db)
        db.commit()

        logger.info(f"Economic indicators update complete: {results}")

        return results

    except Exception as e:
        logger.error(f"Economic indicators update failed: {e}")
        raise self.retry(exc=e)

    finally:
        db.close()


def _fetch_fred_series(api_key: str, series_id: str) -> Optional[Dict[str, Any]]:
    """Fetch latest data for a FRED series."""
    url = "https://api.stlouisfed.org/fred/series/observations"

    params = {
        "series_id": series_id,
        "api_key": api_key,
        "file_type": "json",
        "sort_order": "desc",
        "limit": 2,  # Get latest and previous for change calculation
    }

    try:
        with httpx.Client(timeout=30) as client:
            response = client.get(url, params=params)
            response.raise_for_status()

            data = response.json()
            observations = data.get("observations", [])

            if not observations:
                return None

            latest = observations[0]
            previous = observations[1] if len(observations) > 1 else None

            return {
                "value": float(latest["value"]) if latest["value"] != "." else None,
                "date": datetime.strptime(latest["date"], "%Y-%m-%d").date(),
                "previous_value": float(previous["value"]) if previous and previous["value"] != "." else None,
            }

    except Exception as e:
        logger.error(f"FRED API error for {series_id}: {e}")
        return None


def _store_indicator(db, series_id: str, data: Dict[str, Any]):
    """Store or update an economic indicator."""
    series_info = FRED_SERIES.get(series_id, {})

    # Check if we already have this date
    existing = db.query(EconomicIndicator).filter(
        EconomicIndicator.indicator_code == series_id,
        EconomicIndicator.date == data["date"],
    ).first()

    if existing:
        # Update existing
        existing.value = Decimal(str(data["value"])) if data["value"] else None
        existing.previous_value = Decimal(str(data["previous_value"])) if data["previous_value"] else None

        if data["value"] and data["previous_value"]:
            change = ((data["value"] - data["previous_value"]) / data["previous_value"]) * 100
            existing.change_percent = Decimal(str(round(change, 4)))

    else:
        # Create new
        indicator = EconomicIndicator(
            indicator_code=series_id,
            indicator_name=series_info.get("name", series_id),
            source="FRED",
            value=Decimal(str(data["value"])) if data["value"] else None,
            date=data["date"],
            previous_value=Decimal(str(data["previous_value"])) if data["previous_value"] else None,
        )

        if data["value"] and data["previous_value"]:
            change = ((data["value"] - data["previous_value"]) / data["previous_value"]) * 100
            indicator.change_percent = Decimal(str(round(change, 4)))

        db.add(indicator)


def _calculate_economic_signals(db):
    """Calculate economic signals based on latest indicators."""
    # Get latest unemployment rate
    unemployment = db.query(EconomicIndicator).filter(
        EconomicIndicator.indicator_code == "UNRATE"
    ).order_by(EconomicIndicator.date.desc()).first()

    if unemployment and unemployment.value:
        # Simple signal calculation
        if unemployment.value > 6:
            signal = "contraction"
        elif unemployment.value > 4.5:
            signal = "stable"
        else:
            signal = "expansion"

        unemployment.economic_signal = signal


def _update_with_mock_data(db) -> Dict[str, Any]:
    """Update with mock data when no API key available."""
    logger.info("Using mock economic data")

    today = date.today()

    mock_data = [
        {
            "code": "UNRATE",
            "name": "Unemployment Rate",
            "value": Decimal("3.7"),
            "previous": Decimal("3.8"),
            "signal": "expansion",
        },
        {
            "code": "CPIMEDSL",
            "name": "Medical Care CPI",
            "value": Decimal("537.891"),
            "previous": Decimal("535.432"),
            "signal": "stable",
        },
    ]

    for item in mock_data:
        indicator = EconomicIndicator(
            indicator_code=item["code"],
            indicator_name=item["name"],
            source="MOCK",
            value=item["value"],
            date=today,
            previous_value=item["previous"],
            economic_signal=item["signal"],
        )

        # Check for existing
        existing = db.query(EconomicIndicator).filter(
            EconomicIndicator.indicator_code == item["code"],
            EconomicIndicator.date == today,
        ).first()

        if not existing:
            db.add(indicator)

    db.commit()

    return {
        "updated": len(mock_data),
        "source": "mock",
        "series": [{"id": d["code"], "value": float(d["value"])} for d in mock_data],
    }


@shared_task
def get_recession_pricing_factor() -> Dict[str, Any]:
    """
    Calculate a pricing adjustment factor based on economic conditions.

    Returns a factor that can be used to adjust settlement offers
    during economic downturns (hospitals more motivated to settle).

    Returns:
        dict with pricing factor and explanation
    """
    db = SessionLocal()
    try:
        # Get latest unemployment
        unemployment = db.query(EconomicIndicator).filter(
            EconomicIndicator.indicator_code == "UNRATE"
        ).order_by(EconomicIndicator.date.desc()).first()

        # Get medical CPI trend
        cpi = db.query(EconomicIndicator).filter(
            EconomicIndicator.indicator_code == "CPIMEDSL"
        ).order_by(EconomicIndicator.date.desc()).first()

        # Default factor (1.0 = no adjustment)
        factor = 1.0
        reasons = []

        if unemployment and unemployment.value:
            unemp = float(unemployment.value)

            if unemp > 6:
                # High unemployment - hospitals more motivated to settle
                factor = 0.85  # 15% more aggressive offers
                reasons.append(f"High unemployment ({unemp}%) - hospitals seeking cash flow")
            elif unemp > 5:
                factor = 0.92
                reasons.append(f"Elevated unemployment ({unemp}%) - moderate pressure")
            elif unemp < 3.5:
                factor = 1.05  # Slightly less aggressive in boom times
                reasons.append(f"Low unemployment ({unemp}%) - hospitals have leverage")

        if cpi and cpi.change_percent:
            cpi_change = float(cpi.change_percent)

            if cpi_change > 5:
                # High medical inflation - costs rising fast
                factor *= 0.95
                reasons.append(f"High medical inflation ({cpi_change:.1f}%) - costs rising")

        return {
            "factor": round(factor, 3),
            "interpretation": "multiply_settlement_offer",
            "reasons": reasons,
            "data_date": str(unemployment.date) if unemployment else None,
        }

    finally:
        db.close()
