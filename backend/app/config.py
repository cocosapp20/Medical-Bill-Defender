"""Application configuration using pydantic-settings."""

from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Application
    app_name: str = "Medical Bill Defender"
    environment: str = "development"
    debug: bool = True
    api_v1_prefix: str = "/api/v1"

    # Database
    database_url: str = "postgresql://mbd_user:mbd_password@localhost:5432/medical_bill_defender"

    # Redis & Celery
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/0"
    celery_result_backend: str = "redis://localhost:6379/1"

    # AWS (for S3, Textract OCR)
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_region: str = "us-east-1"
    s3_bucket_name: str = "medical-bill-defender-uploads"

    # Email (for notifications)
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_from: str = "noreply@medicalbilldefender.com"

    # Search defaults
    default_search_radius_miles: int = 50
    max_search_radius_miles: int = 100
    max_search_results: int = 50

    # Ingestion
    data_dir: str = "/data"
    max_download_retries: int = 3
    download_timeout_seconds: int = 300

    # Admin
    admin_api_key: str = "dev-admin-key-change-in-production"

    # JWT Authentication
    jwt_secret_key: str = "dev-secret-key-change-in-production-use-openssl-rand-hex-32"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60  # 1 hour
    jwt_refresh_token_expire_days: int = 7  # 7 days

    # File Upload
    upload_dir: str = "/data/uploads"
    max_upload_size_mb: int = 20

    # OCR Settings
    google_cloud_credentials_path: str = ""
    ocr_confidence_threshold: float = 0.7
    ocr_max_pages: int = 20
    ocr_dpi: int = 300

    # Stripe Payment Processing
    stripe_secret_key: str = ""  # sk_test_xxx or sk_live_xxx
    stripe_publishable_key: str = ""  # pk_test_xxx or pk_live_xxx
    stripe_webhook_secret: str = ""  # whsec_xxx

    # Affirm BNPL (Buy Now, Pay Later)
    affirm_public_key: str = ""
    affirm_private_key: str = ""
    affirm_webhook_secret: str = ""
    affirm_environment: str = "sandbox"  # "sandbox" or "production"

    # Payment Settings
    deposit_amount_cents: int = 4900  # $49.00
    success_fee_percent: float = 25.0  # 25%
    max_success_fee_cents: int = 200000  # $2,000 cap
    affirm_threshold_cents: int = 50000  # Offer Affirm if fee > $500

    # FRED API (Economic Data)
    fred_api_key: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
