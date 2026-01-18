"""
Task Status API Endpoints

Endpoints for checking background task status and results.
Users can poll these endpoints to track progress of bill analysis,
ingestion, and other async operations.
"""

import logging
from typing import Optional, List
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.db.models import TaskStatus, User
from app.api.v1.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()


# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Schemas
class TaskStatusResponse(BaseModel):
    """Task status response."""
    task_id: str
    celery_task_id: str
    task_name: str
    task_type: str
    status: str
    progress: int
    progress_message: Optional[str] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    result: Optional[dict] = None
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


class TaskListResponse(BaseModel):
    """List of tasks."""
    tasks: List[TaskStatusResponse]
    total: int


class TaskCreateRequest(BaseModel):
    """Request to create a task tracking record."""
    celery_task_id: str
    task_name: str
    task_type: str
    queue: Optional[str] = None
    bill_id: Optional[str] = None
    hospital_id: Optional[str] = None


@router.get("/tasks/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Get status of a specific task.

    The task_id can be either:
    - The internal task ID (UUID)
    - The Celery task ID (string)
    """
    # Try to find by internal ID first
    task = None
    try:
        task = db.query(TaskStatus).filter(TaskStatus.id == task_id).first()
    except Exception:
        pass

    # Try by Celery task ID
    if not task:
        task = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Check ownership (unless admin)
    if task.user_id and task.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this task")

    return TaskStatusResponse(
        task_id=str(task.id),
        celery_task_id=task.celery_task_id,
        task_name=task.task_name,
        task_type=task.task_type,
        status=task.status,
        progress=task.progress or 0,
        progress_message=task.progress_message,
        created_at=task.created_at,
        started_at=task.started_at,
        completed_at=task.completed_at,
        result=task.result,
        error_message=task.error_message,
    )


@router.get("/tasks", response_model=TaskListResponse)
async def list_tasks(
    task_type: Optional[str] = Query(None, description="Filter by task type"),
    status: Optional[str] = Query(None, description="Filter by status"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    List tasks for the current user.

    Optional filters:
    - task_type: audit, ingest, scout, economy
    - status: pending, running, completed, failed
    """
    query = db.query(TaskStatus).filter(TaskStatus.user_id == current_user.id)

    if task_type:
        query = query.filter(TaskStatus.task_type == task_type)

    if status:
        query = query.filter(TaskStatus.status == status)

    total = query.count()

    tasks = query.order_by(TaskStatus.created_at.desc()).offset(offset).limit(limit).all()

    return TaskListResponse(
        tasks=[
            TaskStatusResponse(
                task_id=str(t.id),
                celery_task_id=t.celery_task_id,
                task_name=t.task_name,
                task_type=t.task_type,
                status=t.status,
                progress=t.progress or 0,
                progress_message=t.progress_message,
                created_at=t.created_at,
                started_at=t.started_at,
                completed_at=t.completed_at,
                result=t.result,
                error_message=t.error_message,
            )
            for t in tasks
        ],
        total=total,
    )


@router.post("/tasks/{task_id}/cancel")
async def cancel_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Cancel a running task.

    Only works for tasks that are pending or running.
    """
    task = db.query(TaskStatus).filter(
        TaskStatus.celery_task_id == task_id
    ).first()

    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if task.user_id and task.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    if task.status not in ["pending", "running"]:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot cancel task in {task.status} status"
        )

    # Revoke the Celery task
    from app.worker import celery_app
    celery_app.control.revoke(task.celery_task_id, terminate=True)

    # Update status
    task.status = "revoked"
    task.completed_at = datetime.utcnow()
    db.commit()

    return {"status": "cancelled", "task_id": task_id}


@router.get("/tasks/{task_id}/poll")
async def poll_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Lightweight poll endpoint for checking task status.

    Returns minimal data for efficient polling from frontend.
    """
    task = db.query(TaskStatus).filter(
        TaskStatus.celery_task_id == task_id
    ).first()

    if not task:
        # Check Celery directly as fallback
        from app.worker import celery_app
        result = celery_app.AsyncResult(task_id)

        return {
            "task_id": task_id,
            "status": result.state.lower(),
            "progress": 100 if result.ready() else 0,
            "ready": result.ready(),
        }

    return {
        "task_id": task_id,
        "status": task.status,
        "progress": task.progress or 0,
        "progress_message": task.progress_message,
        "ready": task.status in ["completed", "failed", "revoked"],
    }


def create_task_record(
    db: Session,
    celery_task_id: str,
    task_name: str,
    task_type: str,
    user_id: Optional[UUID] = None,
    bill_id: Optional[UUID] = None,
    hospital_id: Optional[UUID] = None,
    queue: Optional[str] = None,
) -> TaskStatus:
    """
    Create a task tracking record.

    Called when a Celery task is dispatched.
    """
    task = TaskStatus(
        celery_task_id=celery_task_id,
        task_name=task_name,
        task_type=task_type,
        queue=queue,
        user_id=user_id,
        bill_id=bill_id,
        hospital_id=hospital_id,
        status="pending",
        progress=0,
    )
    db.add(task)
    db.commit()
    db.refresh(task)

    return task
