"""Authentication schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class UserBase(BaseModel):
    """Base user fields."""

    email: EmailStr
    name: str = Field(..., min_length=1, max_length=255)


class UserCreate(UserBase):
    """User registration request."""

    password: str = Field(..., min_length=8, max_length=128)


class UserLogin(BaseModel):
    """User login request."""

    email: EmailStr
    password: str


class UserResponse(UserBase):
    """User data response (excludes password)."""

    id: UUID
    is_active: bool
    is_verified: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    """User profile update request."""

    name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None


class PasswordChange(BaseModel):
    """Password change request."""

    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)


class Token(BaseModel):
    """JWT token response."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds for access token


class RefreshTokenRequest(BaseModel):
    """Request to refresh tokens using a refresh token."""

    refresh_token: str


class TokenData(BaseModel):
    """Data extracted from JWT token."""

    user_id: Optional[UUID] = None
    email: Optional[str] = None


class AuthResponse(BaseModel):
    """Full authentication response with user and token."""

    user: UserResponse
    token: Token


class MessageResponse(BaseModel):
    """Simple message response."""

    message: str
