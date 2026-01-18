"""
Background Task Modules

Task modules for Celery background processing:
- audit_tasks: User-facing bill analysis (fast, <1 min)
- ingest_tasks: Heavy MRF file processing (slow, hours)
- scout_tasks: MRF URL discovery and hunting
- economy_tasks: Economic indicator updates
"""

from app.tasks.audit_tasks import run_bill_autopsy, process_ocr, send_notification
from app.tasks.ingest_tasks import process_hospital_mrf, batch_ingest_hospitals
from app.tasks.scout_tasks import hunt_missing_url, bulk_mrf_discovery
from app.tasks.economy_tasks import update_economic_indicators

__all__ = [
    "run_bill_autopsy",
    "process_ocr",
    "send_notification",
    "process_hospital_mrf",
    "batch_ingest_hospitals",
    "hunt_missing_url",
    "bulk_mrf_discovery",
    "update_economic_indicators",
]
