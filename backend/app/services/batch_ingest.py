"""
Batch Price Ingestion Service

Ingests prices from all hospitals with MRF URLs.
Prioritizes JSON format files and handles errors gracefully.
"""

import logging
import time
from datetime import datetime
from typing import Optional
import uuid

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.models import Hospital, IngestionRun, CashPrice, NegotiatedRate
from app.services.price_ingest import PriceIngestService

logger = logging.getLogger(__name__)


class BatchIngestService:
    """Service for batch ingestion of hospital prices."""

    def __init__(self, db: Session):
        self.db = db

    def get_hospitals_to_ingest(
        self,
        format_filter: Optional[str] = None,
        limit: Optional[int] = None,
        skip_ingested: bool = True,
    ) -> list[Hospital]:
        """
        Get hospitals that need price ingestion.

        Args:
            format_filter: 'json' to only get JSON format URLs
            limit: Max hospitals to return
            skip_ingested: Skip hospitals that have been successfully ingested
        """
        query = self.db.query(Hospital).filter(Hospital.mrf_url.isnot(None))

        if format_filter == "json":
            query = query.filter(
                Hospital.mrf_url.ilike("%.json") |
                Hospital.mrf_url.ilike("%.json.%") |
                Hospital.mrf_url.ilike("%json%")
            )

        if skip_ingested:
            # Exclude hospitals with successful ingestion runs
            ingested_ids = self.db.query(IngestionRun.hospital_id).filter(
                IngestionRun.status == 'completed'
            ).distinct()
            query = query.filter(~Hospital.id.in_(ingested_ids))

        # Order by hospitals with JSON URLs first (they're more likely to work)
        from sqlalchemy import case
        query = query.order_by(
            # JSON files first
            case(
                (Hospital.mrf_url.ilike("%.json"), 0),
                else_=1
            ),
            Hospital.name
        )

        if limit:
            query = query.limit(limit)

        return query.all()

    def ingest_all(
        self,
        format_filter: Optional[str] = None,
        limit: Optional[int] = None,
        skip_ingested: bool = True,
        timeout_per_hospital: int = 300,
    ) -> dict:
        """
        Ingest prices from all eligible hospitals.

        Args:
            format_filter: 'json' to only process JSON files
            limit: Max hospitals to process
            skip_ingested: Skip already-ingested hospitals
            timeout_per_hospital: Timeout in seconds per hospital

        Returns:
            Summary statistics
        """
        hospitals = self.get_hospitals_to_ingest(
            format_filter=format_filter,
            limit=limit,
            skip_ingested=skip_ingested,
        )

        logger.info(f"Starting batch ingestion for {len(hospitals)} hospitals")

        stats = {
            'total_hospitals': len(hospitals),
            'successful': 0,
            'failed': 0,
            'skipped': 0,
            'total_cash_prices': 0,
            'total_negotiated_rates': 0,
            'errors': [],
            'started_at': datetime.utcnow().isoformat(),
        }

        for i, hospital in enumerate(hospitals):
            progress = f"[{i+1}/{len(hospitals)}]"
            logger.info(f"{progress} Processing {hospital.name} ({hospital.cms_ccn})")

            try:
                result = self._ingest_hospital(hospital, timeout_per_hospital)

                if result:
                    stats['successful'] += 1
                    stats['total_cash_prices'] += result.get('cash_prices_inserted', 0)
                    stats['total_negotiated_rates'] += result.get('negotiated_rates_inserted', 0)
                    logger.info(
                        f"{progress} Success: {result.get('cash_prices_inserted', 0)} cash, "
                        f"{result.get('negotiated_rates_inserted', 0)} negotiated"
                    )
                else:
                    stats['skipped'] += 1

            except Exception as e:
                stats['failed'] += 1
                error_msg = f"{hospital.name}: {str(e)[:100]}"
                stats['errors'].append(error_msg)
                logger.error(f"{progress} Failed: {e}")

            # Commit after each hospital to avoid losing progress
            self.db.commit()

            # Brief pause to be respectful to servers
            time.sleep(0.5)

        stats['completed_at'] = datetime.utcnow().isoformat()
        stats['errors'] = stats['errors'][:20]  # Keep only first 20 errors

        logger.info(f"Batch ingestion complete: {stats['successful']} succeeded, {stats['failed']} failed")
        return stats

    def _ingest_hospital(self, hospital: Hospital, timeout: int) -> Optional[dict]:
        """Ingest prices from a single hospital."""
        if not hospital.mrf_url:
            return None

        # Check URL format
        url = hospital.mrf_url.lower()
        is_json = '.json' in url
        is_csv = '.csv' in url
        is_xlsx = '.xlsx' in url or '.xls' in url

        # Skip XLSX for now (not implemented)
        if is_xlsx:
            logger.info(f"Skipping XLSX format: {hospital.mrf_url[:60]}...")
            return None

        # Process JSON and CSV files
        service = PriceIngestService(self.db)
        return service.ingest_hospital(hospital.id, hospital.mrf_url)

    def get_ingestion_stats(self) -> dict:
        """Get current ingestion statistics."""
        total_hospitals = self.db.query(Hospital).count()
        hospitals_with_urls = self.db.query(Hospital).filter(
            Hospital.mrf_url.isnot(None)
        ).count()

        successful_runs = self.db.query(IngestionRun).filter(
            IngestionRun.status == 'completed'
        ).count()

        failed_runs = self.db.query(IngestionRun).filter(
            IngestionRun.status == 'failed'
        ).count()

        total_cash = self.db.query(CashPrice).count()
        total_negotiated = self.db.query(NegotiatedRate).count()

        return {
            'total_hospitals': total_hospitals,
            'hospitals_with_mrf_urls': hospitals_with_urls,
            'successful_ingestions': successful_runs,
            'failed_ingestions': failed_runs,
            'pending': hospitals_with_urls - successful_runs - failed_runs,
            'total_cash_prices': total_cash,
            'total_negotiated_rates': total_negotiated,
        }


# CLI runner
if __name__ == "__main__":
    import sys
    import argparse
    sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(levelname)s - %(message)s'
    )

    parser = argparse.ArgumentParser(description='Batch ingest hospital prices')
    parser.add_argument('--limit', type=int, help='Max hospitals to process')
    parser.add_argument('--json-only', action='store_true', help='Only process JSON files')
    parser.add_argument('--include-ingested', action='store_true', help='Re-ingest already processed hospitals')
    parser.add_argument('--stats', action='store_true', help='Show current stats only')
    args = parser.parse_args()

    from app.db.database import SessionLocal

    db = SessionLocal()
    try:
        service = BatchIngestService(db)

        if args.stats:
            stats = service.get_ingestion_stats()
            print("\n=== Ingestion Statistics ===")
            for key, value in stats.items():
                print(f"  {key}: {value}")
        else:
            stats = service.ingest_all(
                format_filter='json' if args.json_only else None,
                limit=args.limit,
                skip_ingested=not args.include_ingested,
            )
            print(f"\n=== Batch Ingestion Results ===")
            for key, value in stats.items():
                if key != 'errors':
                    print(f"  {key}: {value}")
            if stats['errors']:
                print(f"\n  First {len(stats['errors'])} errors:")
                for err in stats['errors']:
                    print(f"    - {err}")
    finally:
        db.close()
