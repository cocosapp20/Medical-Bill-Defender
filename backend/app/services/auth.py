"""Authentication service for user management and JWT handling."""

from datetime import datetime, timedelta
from typing import Optional
from uuid import UUID

import structlog
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db.models import User

logger = structlog.get_logger()
settings = get_settings()

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class AuthService:
    """Service for authentication operations."""

    def __init__(self, db: Session):
        self.db = db

    def get_user_by_email(self, email: str) -> Optional[User]:
        """Get user by email address."""
        return self.db.query(User).filter(User.email == email.lower()).first()

    def get_user_by_id(self, user_id: UUID) -> Optional[User]:
        """Get user by ID."""
        return self.db.query(User).filter(User.id == user_id).first()

    def create_user(self, email: str, password: str, name: str) -> User:
        """Create a new user account."""
        # Check if email already exists
        if self.get_user_by_email(email):
            raise ValueError("Email already registered")

        # Hash password and create user
        password_hash = self.hash_password(password)
        user = User(
            email=email.lower(),
            password_hash=password_hash,
            name=name,
            is_active=True,
            is_verified=False,
        )
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)

        logger.info("user_created", user_id=str(user.id), email=email)
        return user

    def authenticate_user(self, email: str, password: str) -> Optional[User]:
        """Authenticate user with email and password."""
        user = self.get_user_by_email(email)
        if not user:
            logger.warning("auth_failed_user_not_found", email=email)
            return None
        if not self.verify_password(password, user.password_hash):
            logger.warning("auth_failed_invalid_password", email=email)
            return None
        if not user.is_active:
            logger.warning("auth_failed_user_inactive", email=email)
            return None

        logger.info("user_authenticated", user_id=str(user.id), email=email)
        return user

    def update_user(self, user: User, name: Optional[str] = None, email: Optional[str] = None) -> User:
        """Update user profile."""
        if name is not None:
            user.name = name
        if email is not None:
            # Check if new email is already taken by another user
            existing = self.get_user_by_email(email)
            if existing and existing.id != user.id:
                raise ValueError("Email already registered")
            user.email = email.lower()

        self.db.commit()
        self.db.refresh(user)
        logger.info("user_updated", user_id=str(user.id))
        return user

    def change_password(self, user: User, current_password: str, new_password: str) -> bool:
        """Change user password."""
        if not self.verify_password(current_password, user.password_hash):
            logger.warning("password_change_failed_invalid_current", user_id=str(user.id))
            return False

        user.password_hash = self.hash_password(new_password)
        self.db.commit()
        logger.info("password_changed", user_id=str(user.id))
        return True

    @staticmethod
    def hash_password(password: str) -> str:
        """Hash a password using bcrypt."""
        return pwd_context.hash(password)

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """Verify a password against its hash."""
        return pwd_context.verify(plain_password, hashed_password)

    @staticmethod
    def create_access_token(user_id: UUID, email: str, expires_delta: Optional[timedelta] = None) -> str:
        """Create a JWT access token."""
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(minutes=settings.jwt_access_token_expire_minutes)

        to_encode = {
            "sub": str(user_id),
            "email": email,
            "type": "access",
            "exp": expire,
            "iat": datetime.utcnow(),
        }

        encoded_jwt = jwt.encode(
            to_encode,
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        )
        return encoded_jwt

    @staticmethod
    def create_refresh_token(user_id: UUID, email: str, expires_delta: Optional[timedelta] = None) -> str:
        """Create a JWT refresh token with longer expiration."""
        if expires_delta:
            expire = datetime.utcnow() + expires_delta
        else:
            expire = datetime.utcnow() + timedelta(days=settings.jwt_refresh_token_expire_days)

        to_encode = {
            "sub": str(user_id),
            "email": email,
            "type": "refresh",
            "exp": expire,
            "iat": datetime.utcnow(),
        }

        encoded_jwt = jwt.encode(
            to_encode,
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        )
        return encoded_jwt

    @staticmethod
    def decode_token(token: str) -> Optional[dict]:
        """Decode and validate a JWT token."""
        try:
            payload = jwt.decode(
                token,
                settings.jwt_secret_key,
                algorithms=[settings.jwt_algorithm],
            )
            return payload
        except JWTError as e:
            logger.warning("token_decode_failed", error=str(e))
            return None

    @staticmethod
    def decode_refresh_token(token: str) -> Optional[dict]:
        """Decode and validate a refresh token."""
        payload = AuthService.decode_token(token)
        if payload is None:
            return None
        if payload.get("type") != "refresh":
            logger.warning("invalid_token_type", expected="refresh", got=payload.get("type"))
            return None
        return payload
