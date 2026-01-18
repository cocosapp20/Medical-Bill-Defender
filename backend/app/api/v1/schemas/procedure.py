"""Procedure-related schemas."""

from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ProcedureSuggestion(BaseModel):
    """Single procedure suggestion."""

    display: str
    description: Optional[str] = None
    procedure_family_id: Optional[UUID] = None
    procedure_code: Optional[str] = None
    code_type: Optional[str] = None
    primary_codes: list[str] = Field(default_factory=list)
    match_type: str  # family_name, code, description


class ProcedureSuggestResponse(BaseModel):
    """Procedure suggestion response."""

    suggestions: list[ProcedureSuggestion]


class ProcedureFamily(BaseModel):
    """Procedure family for display."""

    id: UUID
    name: str
    description: Optional[str] = None
    body_system: Optional[str] = "General"
    primary_code: Optional[str] = None


class ProcedureCategory(BaseModel):
    """Category of procedures grouped by body system."""

    body_system: str
    display_name: str
    procedures: list[ProcedureFamily]


class AllProceduresResponse(BaseModel):
    """Response containing all available procedures."""

    categories: list[ProcedureCategory]
    total_count: int
