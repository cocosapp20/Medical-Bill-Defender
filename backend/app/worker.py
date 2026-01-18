"""
Celery Worker Configuration - The Crew Engine

This module configures the Celery application for background task processing.
It defines task queues, routing, and worker behavior.

Queues:
- user_facing: Fast tasks (<1 min) - bill audits, OCR, notifications
- heavy_data: Slow tasks (hours) - MRF ingestion, bulk processing
- scheduled: Periodic tasks - economic updates, cleanup

Run the worker:
    celery -A app.worker.celery_app worker --loglevel=info -Q user_facing,heavy_data

Run the scheduler (for periodic tasks):
    celery -A app.worker.celery_app beat --loglevel=info
"""

import os
from celery import Celery
from celery.schedules import crontab
from kombu import Queue

from app.config import get_settings

settings = get_settings()

# Create Celery application
celery_app = Celery(
    "medical_defender_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=[
        "app.tasks.audit_tasks",
        "app.tasks.ingest_tasks",
        "app.tasks.scout_tasks",
        "app.tasks.economy_tasks",
    ],
)

# Celery Configuration
celery_app.conf.update(
    # Task settings
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,

    # Result expiration (7 days)
    result_expires=60 * 60 * 24 * 7,

    # Task acknowledgement settings
    task_acks_late=True,  # Tasks acknowledged after completion (safer)
    task_reject_on_worker_lost=True,  # Re-queue if worker dies

    # Worker prefetch (how many tasks to grab at once)
    worker_prefetch_multiplier=1,  # One task at a time for heavy jobs

    # Concurrency (per worker process)
    worker_concurrency=4,  # Adjust based on server resources

    # Task time limits
    task_soft_time_limit=3600,  # 1 hour soft limit (warning)
    task_time_limit=7200,  # 2 hour hard limit (kill)

    # Retry settings
    task_default_retry_delay=60,  # 1 minute between retries
    task_max_retries=3,

    # Task tracking
    task_track_started=True,  # Track when tasks start running
    task_send_sent_event=True,

    # Memory leak prevention
    worker_max_tasks_per_child=100,  # Restart worker after 100 tasks
)

# Define task queues
celery_app.conf.task_queues = (
    # Fast, user-facing tasks (bill audits, notifications)
    Queue("user_facing", routing_key="user_facing"),

    # Heavy data processing (50GB MRF files)
    Queue("heavy_data", routing_key="heavy_data"),

    # Scheduled/periodic tasks
    Queue("scheduled", routing_key="scheduled"),

    # Default queue
    Queue("default", routing_key="default"),
)

# Route tasks to appropriate queues
celery_app.conf.task_routes = {
    # User-facing tasks go to fast queue
    "app.tasks.audit_tasks.*": {"queue": "user_facing"},

    # Heavy data tasks go to big server queue
    "app.tasks.ingest_tasks.*": {"queue": "heavy_data"},

    # Scout tasks can be heavy (lots of HTTP requests)
    "app.tasks.scout_tasks.*": {"queue": "heavy_data"},

    # Economy tasks are scheduled
    "app.tasks.economy_tasks.*": {"queue": "scheduled"},
}

# Periodic task schedule (Celery Beat)
celery_app.conf.beat_schedule = {
    # Update economic indicators daily at 6 AM UTC
    "update-economic-indicators-daily": {
        "task": "app.tasks.economy_tasks.update_economic_indicators",
        "schedule": crontab(hour=6, minute=0),
        "options": {"queue": "scheduled"},
    },

    # Retry failed ingestions every 6 hours
    "retry-failed-ingestions": {
        "task": "app.tasks.ingest_tasks.retry_failed_ingestions",
        "schedule": crontab(minute=0, hour="*/6"),
        "options": {"queue": "heavy_data"},
    },

    # Clean up old task statuses weekly
    "cleanup-old-task-statuses": {
        "task": "app.tasks.audit_tasks.cleanup_old_tasks",
        "schedule": crontab(hour=2, minute=0, day_of_week="sunday"),
        "options": {"queue": "scheduled"},
    },

    # Scout for new MRF URLs weekly
    "scout-new-mrf-urls": {
        "task": "app.tasks.scout_tasks.bulk_mrf_discovery",
        "schedule": crontab(hour=3, minute=0, day_of_week="saturday"),
        "options": {"queue": "heavy_data"},
    },
}

# Task priority (lower number = higher priority)
celery_app.conf.task_default_priority = 5
celery_app.conf.task_queue_max_priority = 10


# Task base class with database session management
class DatabaseTask(celery_app.Task):
    """Base task class that provides database session management."""

    _db = None

    @property
    def db(self):
        """Get database session (lazy initialization)."""
        if self._db is None:
            from app.db.database import SessionLocal
            self._db = SessionLocal()
        return self._db

    def after_return(self, status, retval, task_id, args, kwargs, einfo):
        """Clean up database session after task completes."""
        if self._db is not None:
            self._db.close()
            self._db = None


# Register the base task class
celery_app.Task = DatabaseTask


# Signal handlers for task lifecycle events
from celery.signals import task_prerun, task_postrun, task_failure


@task_prerun.connect
def task_prerun_handler(sender=None, task_id=None, task=None, args=None, kwargs=None, **extras):
    """Update TaskStatus when task starts running."""
    from datetime import datetime
    from app.db.database import SessionLocal
    from app.db.models import TaskStatus

    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()

        if task_status:
            task_status.status = "running"
            task_status.started_at = datetime.utcnow()
            db.commit()
    finally:
        db.close()


@task_postrun.connect
def task_postrun_handler(sender=None, task_id=None, task=None, args=None, kwargs=None, retval=None, state=None, **extras):
    """Update TaskStatus when task completes."""
    from datetime import datetime
    from app.db.database import SessionLocal
    from app.db.models import TaskStatus

    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()

        if task_status:
            task_status.status = "completed" if state == "SUCCESS" else state.lower()
            task_status.completed_at = datetime.utcnow()
            task_status.progress = 100

            # Store result if serializable
            if retval is not None:
                try:
                    import json
                    json.dumps(retval)  # Test if serializable
                    task_status.result = retval
                except (TypeError, ValueError):
                    task_status.result = {"message": "Result not serializable"}

            db.commit()
    finally:
        db.close()


@task_failure.connect
def task_failure_handler(sender=None, task_id=None, exception=None, args=None, kwargs=None, traceback=None, einfo=None, **extras):
    """Update TaskStatus when task fails."""
    from datetime import datetime
    from app.db.database import SessionLocal
    from app.db.models import TaskStatus

    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()

        if task_status:
            task_status.status = "failed"
            task_status.completed_at = datetime.utcnow()
            task_status.error_message = str(exception)
            task_status.error_traceback = str(einfo) if einfo else None
            task_status.retry_count += 1
            db.commit()
    finally:
        db.close()


# Health check task
@celery_app.task(bind=True)
def health_check(self):
    """Simple health check task to verify worker is running."""
    return {
        "status": "healthy",
        "worker_id": self.request.hostname,
        "task_id": self.request.id,
    }
