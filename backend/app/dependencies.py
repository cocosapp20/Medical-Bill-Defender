"""FastAPI dependency injection."""

from typing import Generator

from fastapi import Depends, HTTPException, Header
from sqlalchemy.orm import Session

from app.config import get_settings, Settings
from app.db.database import SessionLocal


def get_db() -> Generator[Session, None, None]:
    """Database session dependency."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_settings() -> Settings:
    """Settings dependency."""
    return get_settings()


async def verify_admin_key(
    x_admin_key: str = Header(..., alias="X-Admin-Key"),
    settings: Settings = Depends(get_current_settings),
) -> bool:
    """Verify admin API key for protected endpoints."""
    if x_admin_key != settings.admin_api_key:
        raise HTTPException(status_code=403, detail="Invalid admin API key")
    return True
