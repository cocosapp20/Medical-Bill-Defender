"""
Ingest Tasks - Heavy Data Processing

These tasks handle the heavy lifting:
1. Processing 50GB+ MRF files (streaming with ijson)
2. Batch ingestion of multiple hospitals
3. Retry failed ingestions

Queue: heavy_data (run on big servers, can take hours)
"""

import logging
import time
from datetime import datetime
from typing import Optional, List
from uuid import UUID

from celery import shared_task

from app.db.database import SessionLocal
from app.db.models import Hospital, IngestionRun, TaskStatus

logger = logging.getLogger(__name__)


def update_task_progress(task_id: str, progress: int, message: str):
    """Update task progress in the database."""
    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()
        if task_status:
            task_status.progress = progress
            task_status.progress_message = message
            db.commit()
    finally:
        db.close()


@shared_task(bind=True, max_retries=2, soft_time_limit=14400, time_limit=18000)
def process_hospital_mrf(self, hospital_id: str, mrf_url: Optional[str] = None):
    """
    Process a hospital's Machine-Readable File.

    This task can run for HOURS on large files (50GB+).
    Uses streaming parsing (ijson) to handle huge files without loading into memory.

    Args:
        hospital_id: UUID of the hospital
        mrf_url: Optional override URL (otherwise uses hospital.mrf_url)

    Returns:
        dict with ingestion statistics
    """
    db = SessionLocal()
    try:
        logger.info(f"Starting MRF ingestion for hospital_id={hospital_id}")
        update_task_progress(self.request.id, 1, "Loading hospital data...")

        # Get the hospital
        hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise ValueError(f"Hospital not found: {hospital_id}")

        # Use provided URL or hospital's stored URL
        url = mrf_url or hospital.mrf_url
        if not url:
            raise ValueError(f"No MRF URL for hospital: {hospital.name}")

        # Create ingestion run record
        ingestion_run = IngestionRun(
            hospital_id=UUID(hospital_id),
            source_url=url,
            status="running",
            started_at=datetime.utcnow(),
        )
        db.add(ingestion_run)
        db.commit()

        update_task_progress(self.request.id, 5, f"Downloading from {url[:50]}...")

        # Use the price ingest service
        from app.services.price_ingest import PriceIngestService

        service = PriceIngestService(db)

        try:
            # Run the ingestion (this is the heavy part)
            result = service.ingest_hospital(
                hospital_id=UUID(hospital_id),
                mrf_url=url,
                progress_callback=lambda p, m: update_task_progress(self.request.id, 5 + int(p * 0.9), m)
            )

            # Update ingestion run with results
            ingestion_run.status = "completed"
            ingestion_run.completed_at = datetime.utcnow()
            ingestion_run.records_processed = result.get("records_processed", 0)
            ingestion_run.records_inserted = result.get("cash_prices_inserted", 0) + result.get("negotiated_rates_inserted", 0)

            db.commit()

            update_task_progress(self.request.id, 100, "Ingestion complete!")

            logger.info(f"MRF ingestion complete for {hospital.name}: {result}")

            return {
                "status": "success",
                "hospital_id": str(hospital_id),
                "hospital_name": hospital.name,
                "cash_prices": result.get("cash_prices_inserted", 0),
                "negotiated_rates": result.get("negotiated_rates_inserted", 0),
            }

        except Exception as e:
            # Mark ingestion as failed
            ingestion_run.status = "failed"
            ingestion_run.completed_at = datetime.utcnow()
            ingestion_run.error_log = {"error": str(e)}
            db.commit()
            raise

    except Exception as e:
        logger.error(f"MRF ingestion failed for {hospital_id}: {e}")
        raise self.retry(exc=e, countdown=300)  # Retry after 5 minutes

    finally:
        db.close()


@shared_task(bind=True, soft_time_limit=86400, time_limit=90000)
def batch_ingest_hospitals(
    self,
    hospital_ids: Optional[List[str]] = None,
    format_filter: Optional[str] = None,
    limit: Optional[int] = None,
    skip_ingested: bool = True,
):
    """
    Batch ingest prices from multiple hospitals.

    This task orchestrates multiple hospital ingestions.
    Can run for 24+ hours when processing many hospitals.

    Args:
        hospital_ids: Optional list of specific hospital IDs to process
        format_filter: 'json' to only process JSON files
        limit: Maximum number of hospitals to process
        skip_ingested: Skip hospitals that have been successfully ingested

    Returns:
        dict with batch statistics
    """
    db = SessionLocal()
    try:
        logger.info("Starting batch ingestion")
        update_task_progress(self.request.id, 1, "Querying hospitals to ingest...")

        # Get hospitals to process
        if hospital_ids:
            hospitals = db.query(Hospital).filter(
                Hospital.id.in_([UUID(hid) for hid in hospital_ids])
            ).all()
        else:
            from app.services.batch_ingest import BatchIngestService
            batch_service = BatchIngestService(db)
            hospitals = batch_service.get_hospitals_to_ingest(
                format_filter=format_filter,
                limit=limit,
                skip_ingested=skip_ingested,
            )

        total = len(hospitals)
        logger.info(f"Found {total} hospitals to ingest")

        update_task_progress(self.request.id, 5, f"Processing {total} hospitals...")

        stats = {
            "total": total,
            "successful": 0,
            "failed": 0,
            "skipped": 0,
            "errors": [],
        }

        for i, hospital in enumerate(hospitals):
            progress = int(5 + (i / total) * 90)
            update_task_progress(
                self.request.id,
                progress,
                f"[{i+1}/{total}] Processing {hospital.name}..."
            )

            try:
                # Process this hospital (inline, not as subtask)
                from app.services.price_ingest import PriceIngestService

                service = PriceIngestService(db)

                if not hospital.mrf_url:
                    stats["skipped"] += 1
                    continue

                result = service.ingest_hospital(UUID(hospital.id), hospital.mrf_url)

                if result:
                    stats["successful"] += 1
                else:
                    stats["skipped"] += 1

                db.commit()

            except Exception as e:
                stats["failed"] += 1
                stats["errors"].append(f"{hospital.name}: {str(e)[:100]}")
                logger.error(f"Failed to ingest {hospital.name}: {e}")
                db.rollback()

            # Rate limiting - be nice to servers
            time.sleep(1)

        update_task_progress(self.request.id, 100, "Batch ingestion complete!")

        # Keep only first 20 errors
        stats["errors"] = stats["errors"][:20]

        logger.info(f"Batch ingestion complete: {stats}")

        return stats

    finally:
        db.close()


@shared_task(bind=True)
def retry_failed_ingestions(self, max_retries: int = 3, limit: int = 50):
    """
    Retry failed ingestion runs.

    Runs periodically via Celery Beat.

    Args:
        max_retries: Maximum number of retry attempts per hospital
        limit: Maximum number of hospitals to retry
    """
    db = SessionLocal()
    try:
        logger.info("Checking for failed ingestions to retry...")

        # Find hospitals with failed ingestions that haven't exceeded retry limit
        from sqlalchemy import func

        # Get hospitals with failed runs and no successful runs
        failed_hospitals = db.query(Hospital).join(IngestionRun).filter(
            IngestionRun.status == "failed",
        ).distinct().limit(limit).all()

        retried = 0
        for hospital in failed_hospitals:
            # Count previous failed attempts
            failed_count = db.query(IngestionRun).filter(
                IngestionRun.hospital_id == hospital.id,
                IngestionRun.status == "failed",
            ).count()

            if failed_count >= max_retries:
                logger.info(f"Skipping {hospital.name} - max retries exceeded")
                continue

            # Check if there's a successful run (don't retry if already succeeded)
            has_success = db.query(IngestionRun).filter(
                IngestionRun.hospital_id == hospital.id,
                IngestionRun.status == "completed",
            ).first()

            if has_success:
                continue

            # Queue retry
            logger.info(f"Queuing retry for {hospital.name}")
            process_hospital_mrf.delay(str(hospital.id))
            retried += 1

        logger.info(f"Queued {retried} hospitals for retry")

        return {"retried": retried}

    finally:
        db.close()


@shared_task(bind=True)
def ingest_single_file(self, hospital_id: str, file_path: str, file_type: str = "json"):
    """
    Ingest a single MRF file from local path or S3.

    Used for manual file uploads or testing.

    Args:
        hospital_id: UUID of the hospital
        file_path: Local path or S3 URL
        file_type: 'json' or 'csv'
    """
    db = SessionLocal()
    try:
        logger.info(f"Ingesting file {file_path} for hospital {hospital_id}")

        hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise ValueError(f"Hospital not found: {hospital_id}")

        from app.services.price_ingest import PriceIngestService

        service = PriceIngestService(db)

        # Determine if it's S3 or local
        if file_path.startswith("s3://"):
            # Download from S3 first
            from app.services.s3_service import download_file
            local_path = download_file(file_path)
        else:
            local_path = file_path

        # Read file content
        with open(local_path, "rb") as f:
            content = f.read()

        # Parse based on file type
        if file_type == "json":
            import json
            data = json.loads(content)
            result = service._parse_json_charges(data)
        else:
            result = list(service._parse_csv_charges(content.decode("utf-8")))

        # Insert prices
        # ... (implementation details)

        return {
            "status": "success",
            "hospital_id": str(hospital_id),
            "records_parsed": len(result) if isinstance(result, list) else 0,
        }

    finally:
        db.close()
