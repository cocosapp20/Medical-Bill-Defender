"""Main ingestion orchestrator."""

import uuid
from datetime import datetime
from typing import Optional

import structlog

from app.ingestion.downloader import MRFDownloader
from app.ingestion.adapters.registry import get_adapter
from app.ingestion.adapters.base import NormalizedRate

logger = structlog.get_logger()


class IngestionRunner:
    """
    Orchestrates the full MRF ingestion pipeline:
    1. Download file
    2. Detect format and select adapter
    3. Parse and normalize records
    4. Store to database (or output for testing)
    """

    def __init__(self, data_dir: str = None):
        self.downloader = MRFDownloader(data_dir)
        self.run_id = str(uuid.uuid4())
        self.stats = {
            "records_processed": 0,
            "cash_prices_found": 0,
            "negotiated_rates_found": 0,
            "payers_found": set(),
            "procedures_found": set(),
            "errors": [],
        }

    def run(
        self,
        hospital_id: str,
        mrf_url: str,
        hospital_name: str = "Unknown Hospital",
        store_to_db: bool = False,
    ) -> dict:
        """
        Run full ingestion pipeline for a hospital.

        Args:
            hospital_id: Unique hospital identifier
            mrf_url: URL of the MRF file
            hospital_name: Hospital name for logging
            store_to_db: Whether to store results to database

        Returns:
            Dictionary with ingestion statistics
        """
        logger.info(
            "ingestion_started",
            run_id=self.run_id,
            hospital_id=hospital_id,
            hospital_name=hospital_name,
            mrf_url=mrf_url,
        )

        started_at = datetime.utcnow()

        # Step 1: Download
        download_result = self.downloader.download(mrf_url, hospital_id)

        if not download_result.success:
            logger.error("download_failed", error=download_result.error)
            return {
                "success": False,
                "run_id": self.run_id,
                "error": f"Download failed: {download_result.error}",
                "duration_seconds": (datetime.utcnow() - started_at).total_seconds(),
            }

        file_path = download_result.file_path
        logger.info("download_complete", file_path=file_path)

        # Step 2: Detect adapter
        adapter = get_adapter(file_path)

        if not adapter:
            logger.error("no_adapter_found", file_path=file_path)
            return {
                "success": False,
                "run_id": self.run_id,
                "error": "No adapter found for file format",
                "duration_seconds": (datetime.utcnow() - started_at).total_seconds(),
            }

        logger.info("adapter_selected", adapter=adapter.name)

        # Step 3: Parse and process
        try:
            for rate in adapter.parse(file_path):
                self._process_rate(rate, hospital_id, store_to_db)
        except Exception as e:
            logger.error("parse_error", error=str(e))
            self.stats["errors"].append(str(e))

        # Get adapter stats
        adapter_stats = adapter.get_stats()

        completed_at = datetime.utcnow()
        duration = (completed_at - started_at).total_seconds()

        result = {
            "success": True,
            "run_id": self.run_id,
            "hospital_id": hospital_id,
            "hospital_name": hospital_name,
            "adapter_used": adapter.name,
            "file_path": file_path,
            "file_hash": download_result.file_hash,
            "file_size": download_result.file_size,
            "started_at": started_at.isoformat(),
            "completed_at": completed_at.isoformat(),
            "duration_seconds": duration,
            "stats": {
                "records_processed": self.stats["records_processed"],
                "cash_prices_found": self.stats["cash_prices_found"],
                "negotiated_rates_found": self.stats["negotiated_rates_found"],
                "unique_procedures": len(self.stats["procedures_found"]),
                "unique_payers": len(self.stats["payers_found"]),
                "adapter_records_read": adapter_stats["records_read"],
                "adapter_records_parsed": adapter_stats["records_parsed"],
                "adapter_records_failed": adapter_stats["records_failed"],
            },
            "errors": self.stats["errors"],
        }

        logger.info("ingestion_complete", **{k: v for k, v in result.items() if k != "errors"})

        return result

    def _process_rate(self, rate: NormalizedRate, hospital_id: str, store_to_db: bool):
        """Process a single normalized rate record."""
        self.stats["records_processed"] += 1
        self.stats["procedures_found"].add(rate.procedure_code)

        if rate.negotiated_rate:
            self.stats["negotiated_rates_found"] += 1
            if rate.payer_name:
                self.stats["payers_found"].add(rate.payer_name)
        elif rate.gross_charge or rate.discounted_cash_price:
            self.stats["cash_prices_found"] += 1

        if store_to_db:
            # In production, this would store to the database
            # For now, we just count
            pass

        # Log every 1000 records for progress
        if self.stats["records_processed"] % 1000 == 0:
            logger.info(
                "processing_progress",
                records=self.stats["records_processed"],
                procedures=len(self.stats["procedures_found"]),
            )


def run_ingestion(
    hospital_id: str,
    mrf_url: str,
    hospital_name: str = "Unknown Hospital",
    data_dir: str = None,
    store_to_db: bool = False,
) -> dict:
    """
    Convenience function to run ingestion.

    Args:
        hospital_id: Unique hospital identifier
        mrf_url: URL of the MRF file
        hospital_name: Hospital name for logging
        data_dir: Override data directory
        store_to_db: Whether to store results to database

    Returns:
        Dictionary with ingestion statistics
    """
    runner = IngestionRunner(data_dir)
    return runner.run(hospital_id, mrf_url, hospital_name, store_to_db)
