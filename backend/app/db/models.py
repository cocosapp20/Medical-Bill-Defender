"""SQLAlchemy ORM models."""

import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Date,
)
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.orm import relationship

from app.db.database import Base


class HospitalSystem(Base):
    """Hospital system (parent organization)."""

    __tablename__ = "hospital_systems"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    cms_ccn = Column(String(10))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    hospitals = relationship("Hospital", back_populates="system")


class Hospital(Base):
    """Individual hospital/facility."""

    __tablename__ = "hospitals"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    system_id = Column(UUID(as_uuid=True), ForeignKey("hospital_systems.id"))
    name = Column(String(255), nullable=False)
    cms_ccn = Column(String(10))  # CMS Certification Number (from POS file match)
    npi = Column(String(10))
    facility_type = Column(String(50))
    website_url = Column(Text)
    mrf_url = Column(Text)  # Machine-Readable File URL for price transparency

    # HIFLD source data
    hifld_id = Column(Integer)  # HIFLD OBJECTID for updates
    beds = Column(Integer)
    trauma_level = Column(String(20))  # LEVEL I, LEVEL II, etc.
    has_helipad = Column(Boolean)
    owner_type = Column(String(50))  # GOVERNMENT, NON-PROFIT, PROPRIETARY, etc.
    telephone = Column(String(20))

    # Matching metadata
    ccn_match_score = Column(Numeric(5, 2))  # Confidence score for HIFLD→CCN match
    ccn_match_method = Column(String(20))  # exact, fuzzy, address, manual

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    system = relationship("HospitalSystem", back_populates="hospitals")
    locations = relationship("HospitalLocation", back_populates="hospital")
    cash_prices = relationship("CashPrice", back_populates="hospital")
    negotiated_rates = relationship("NegotiatedRate", back_populates="hospital")
    data_quality = relationship("HospitalDataQuality", back_populates="hospital", uselist=False)
    ingestion_runs = relationship("IngestionRun", back_populates="hospital")
    uploaded_bills = relationship("UploadedBill", back_populates="hospital")

    __table_args__ = (
        Index("idx_hospitals_ccn", "cms_ccn"),
        Index("idx_hospitals_hifld", "hifld_id"),
    )


class HospitalLocation(Base):
    """Hospital location (a hospital may have multiple sites)."""

    __tablename__ = "hospital_locations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id", ondelete="CASCADE"), nullable=False)
    address_line1 = Column(String(255))
    address_line2 = Column(String(255))
    city = Column(String(100), nullable=False)
    state = Column(String(2), nullable=False)
    zip_code = Column(String(10), nullable=False)
    latitude = Column(Numeric(10, 7))
    longitude = Column(Numeric(10, 7))
    is_primary = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="locations")

    __table_args__ = (
        Index("idx_hospital_locations_geo", "latitude", "longitude"),
        Index("idx_hospital_locations_zip", "zip_code"),
    )


class ProcedureFamily(Base):
    """Human-readable procedure groupings."""

    __tablename__ = "procedure_families"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    body_system = Column(String(100))
    common_search_terms = Column(ARRAY(Text))
    created_at = Column(DateTime, default=datetime.utcnow)

    codes = relationship("ProcedureCode", back_populates="family")


class ProcedureCode(Base):
    """Official procedure codes (CPT, HCPCS, DRG)."""

    __tablename__ = "procedure_codes"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code = Column(String(20), nullable=False)
    code_type = Column(String(10), nullable=False)  # CPT, HCPCS, DRG
    description = Column(Text)
    short_description = Column(String(255))
    family_id = Column(UUID(as_uuid=True), ForeignKey("procedure_families.id"))
    is_primary_for_family = Column(Boolean, default=False)
    effective_date = Column(Date)
    termination_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)

    family = relationship("ProcedureFamily", back_populates="codes")
    cash_prices = relationship("CashPrice", back_populates="procedure_code")
    negotiated_rates = relationship("NegotiatedRate", back_populates="procedure_code")
    baselines = relationship("ProcedureBaseline", back_populates="procedure_code")

    __table_args__ = (
        Index("idx_procedure_codes_code", "code"),
        Index("idx_procedure_codes_family", "family_id"),
    )


class Payer(Base):
    """Insurance payer."""

    __tablename__ = "payers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    canonical_name = Column(String(255), nullable=False, unique=True)
    display_name = Column(String(255))
    payer_type = Column(String(50))  # commercial, medicare, medicaid
    parent_payer_id = Column(UUID(as_uuid=True), ForeignKey("payers.id"))
    logo_url = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    aliases = relationship("PayerAlias", back_populates="payer")
    negotiated_rates = relationship("NegotiatedRate", back_populates="payer")


class PayerAlias(Base):
    """Aliases for payer name matching."""

    __tablename__ = "payer_aliases"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    payer_id = Column(UUID(as_uuid=True), ForeignKey("payers.id", ondelete="CASCADE"), nullable=False)
    alias = Column(String(255), nullable=False)
    source = Column(String(50))  # mrf, manual, cms
    created_at = Column(DateTime, default=datetime.utcnow)

    payer = relationship("Payer", back_populates="aliases")

    __table_args__ = (Index("idx_payer_aliases_alias", "alias"),)


class IngestionRun(Base):
    """Record of data ingestion runs."""

    __tablename__ = "ingestion_runs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    started_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    completed_at = Column(DateTime)
    status = Column(String(20), default="running")  # running, success, failed, partial
    source_url = Column(Text)
    source_file_name = Column(String(255))
    source_file_hash = Column(String(64))
    source_file_size_bytes = Column(Integer)
    source_file_date = Column(Date)
    records_processed = Column(Integer, default=0)
    records_inserted = Column(Integer, default=0)
    records_updated = Column(Integer, default=0)
    records_failed = Column(Integer, default=0)
    error_log = Column(JSONB)
    adapter_used = Column(String(100))
    created_at = Column(DateTime, default=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="ingestion_runs")

    __table_args__ = (
        Index("idx_ingestion_runs_hospital", "hospital_id"),
        Index("idx_ingestion_runs_status", "status"),
    )


class CashPrice(Base):
    """Cash/self-pay prices."""

    __tablename__ = "cash_prices"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    procedure_code_id = Column(UUID(as_uuid=True), ForeignKey("procedure_codes.id"), nullable=False)
    ingestion_run_id = Column(UUID(as_uuid=True), ForeignKey("ingestion_runs.id"), nullable=False)

    gross_charge = Column(Numeric(12, 2))
    discounted_cash_price = Column(Numeric(12, 2))
    minimum_price = Column(Numeric(12, 2))
    maximum_price = Column(Numeric(12, 2))

    billing_class = Column(String(20))  # facility, professional, both
    setting = Column(String(20))  # inpatient, outpatient

    raw_description = Column(Text)
    raw_code = Column(String(50))

    quality_score = Column(Numeric(5, 2))
    quality_flags = Column(JSONB)

    effective_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="cash_prices")
    procedure_code = relationship("ProcedureCode", back_populates="cash_prices")

    __table_args__ = (
        Index("idx_cash_prices_hospital", "hospital_id"),
        Index("idx_cash_prices_procedure", "procedure_code_id"),
    )


class NegotiatedRate(Base):
    """Payer-negotiated rates."""

    __tablename__ = "negotiated_rates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False)
    procedure_code_id = Column(UUID(as_uuid=True), ForeignKey("procedure_codes.id"), nullable=False)
    payer_id = Column(UUID(as_uuid=True), ForeignKey("payers.id"), nullable=False)
    ingestion_run_id = Column(UUID(as_uuid=True), ForeignKey("ingestion_runs.id"), nullable=False)

    negotiated_rate = Column(Numeric(12, 2))
    rate_type = Column(String(30))  # negotiated, derived, fee_schedule, percentage
    rate_percent = Column(Numeric(5, 2))

    billing_class = Column(String(20))
    setting = Column(String(20))

    plan_name = Column(String(255))
    raw_payer_name = Column(String(255))
    raw_description = Column(Text)
    raw_code = Column(String(50))

    quality_score = Column(Numeric(5, 2))
    quality_flags = Column(JSONB)

    effective_date = Column(Date)
    expiration_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="negotiated_rates")
    procedure_code = relationship("ProcedureCode", back_populates="negotiated_rates")
    payer = relationship("Payer", back_populates="negotiated_rates")

    __table_args__ = (
        Index("idx_negotiated_rates_hospital", "hospital_id"),
        Index("idx_negotiated_rates_procedure", "procedure_code_id"),
        Index("idx_negotiated_rates_payer", "payer_id"),
        Index("idx_negotiated_rates_composite", "hospital_id", "procedure_code_id", "payer_id"),
    )


class HospitalDataQuality(Base):
    """Per-hospital data quality summary."""

    __tablename__ = "hospital_data_quality"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id"), nullable=False, unique=True)

    last_ingestion_run_id = Column(UUID(as_uuid=True), ForeignKey("ingestion_runs.id"))
    last_successful_ingestion = Column(DateTime)

    total_procedures = Column(Integer, default=0)
    total_payers = Column(Integer, default=0)

    avg_quality_score = Column(Numeric(5, 2))
    recency_score = Column(Numeric(5, 2))
    completeness_score = Column(Numeric(5, 2))
    validity_score = Column(Numeric(5, 2))

    has_cash_prices = Column(Boolean, default=False)
    has_negotiated_rates = Column(Boolean, default=False)

    confidence_tier = Column(String(10))  # high, medium, low

    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    hospital = relationship("Hospital", back_populates="data_quality")


class ProcedureBaseline(Base):
    """Procedure price baselines for ratio calculations."""

    __tablename__ = "procedure_baselines"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    procedure_code_id = Column(UUID(as_uuid=True), ForeignKey("procedure_codes.id"), nullable=False)

    cash_median = Column(Numeric(12, 2))
    cash_mean = Column(Numeric(12, 2))
    cash_stddev = Column(Numeric(12, 2))
    cash_p25 = Column(Numeric(12, 2))
    cash_p75 = Column(Numeric(12, 2))
    cash_sample_size = Column(Integer)

    negotiated_median = Column(Numeric(12, 2))
    negotiated_mean = Column(Numeric(12, 2))
    negotiated_stddev = Column(Numeric(12, 2))
    negotiated_sample_size = Column(Integer)

    region = Column(String(50))  # national, state code, metro area

    calculation_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)

    procedure_code = relationship("ProcedureCode", back_populates="baselines")

    __table_args__ = (Index("idx_procedure_baselines_procedure", "procedure_code_id"),)


# =============================================================================
# USER AUTHENTICATION MODELS
# =============================================================================


class User(Base):
    """User account for authentication."""

    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), nullable=False, unique=True)
    password_hash = Column(String(255), nullable=False)
    name = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    stripe_customer_id = Column(String(255))  # Stripe customer ID for payment processing
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    bills = relationship("UploadedBill", back_populates="user")
    payment_methods = relationship("PaymentMethod", back_populates="user")
    transactions = relationship("PaymentTransaction", back_populates="user")
    poa_documents = relationship("POADocument", back_populates="user")
    case_activations = relationship("CaseActivation", back_populates="user")

    __table_args__ = (Index("idx_users_email", "email"),)


# =============================================================================
# BILL UPLOAD & ANALYSIS MODELS
# =============================================================================


class UploadedBill(Base):
    """User-uploaded medical bill."""

    __tablename__ = "uploaded_bills"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # File information
    filename = Column(String(255), nullable=False)
    file_path = Column(Text, nullable=False)
    file_type = Column(String(20), nullable=False)  # pdf, jpg, png
    file_size_bytes = Column(Integer)

    # Processing status
    upload_status = Column(String(20), default="pending")  # pending, processing, completed, failed
    ocr_status = Column(String(20), default="pending")  # pending, processing, completed, failed
    analysis_status = Column(String(20), default="pending")  # pending, processing, completed, failed

    # Extracted metadata (populated after OCR)
    provider_name = Column(String(255))
    provider_address = Column(Text)
    service_date = Column(Date)
    statement_date = Column(Date)
    account_number = Column(String(100))
    total_billed = Column(Numeric(12, 2))
    insurance_paid = Column(Numeric(12, 2))
    patient_responsibility = Column(Numeric(12, 2))

    # Matched hospital (linked after provider name matching)
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id", ondelete="SET NULL"), nullable=True)
    hospital_match_score = Column(Numeric(5, 2))  # Confidence of the match (0-100)
    hospital_match_type = Column(String(20))  # exact, fuzzy, partial, manual

    # Raw OCR data
    raw_text = Column(Text)
    ocr_confidence = Column(Numeric(5, 2))
    ocr_metadata = Column(JSONB)  # Store additional OCR data

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="bills")
    hospital = relationship("Hospital", back_populates="uploaded_bills")
    charges = relationship("ExtractedCharge", back_populates="bill", cascade="all, delete-orphan")
    analysis = relationship("BillAnalysis", back_populates="bill", uselist=False, cascade="all, delete-orphan")
    dispute_letters = relationship("DisputeLetter", back_populates="bill", cascade="all, delete-orphan")
    poa_document = relationship("POADocument", back_populates="bill", uselist=False, cascade="all, delete-orphan")
    case_activation = relationship("CaseActivation", back_populates="bill", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_uploaded_bills_user", "user_id"),
        Index("idx_uploaded_bills_status", "upload_status"),
        Index("idx_uploaded_bills_hospital", "hospital_id"),
    )


class ExtractedCharge(Base):
    """Individual line item extracted from a bill."""

    __tablename__ = "extracted_charges"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="CASCADE"), nullable=False)

    # Line item details
    line_number = Column(Integer)
    description = Column(Text)
    service_date = Column(Date)
    procedure_code = Column(String(20))
    code_type = Column(String(10))  # CPT, HCPCS, DRG, UNKNOWN
    revenue_code = Column(String(10))
    quantity = Column(Integer, default=1)
    unit_price = Column(Numeric(12, 2))
    total_price = Column(Numeric(12, 2))

    # Analysis results (populated after analysis)
    matched_procedure_id = Column(UUID(as_uuid=True), ForeignKey("procedure_codes.id"))
    market_cash_median = Column(Numeric(12, 2))
    market_cash_p25 = Column(Numeric(12, 2))
    market_cash_p75 = Column(Numeric(12, 2))
    market_negotiated_median = Column(Numeric(12, 2))
    price_percentile = Column(Integer)  # Where this charge falls in market distribution

    # Flags
    is_flagged = Column(Boolean, default=False)
    flag_reason = Column(Text)
    flag_severity = Column(String(20))  # info, warning, critical
    potential_savings = Column(Numeric(12, 2))

    # Raw extraction data
    raw_text = Column(Text)  # Original text from OCR
    extraction_confidence = Column(Numeric(5, 2))

    created_at = Column(DateTime, default=datetime.utcnow)

    bill = relationship("UploadedBill", back_populates="charges")
    matched_procedure = relationship("ProcedureCode")

    __table_args__ = (
        Index("idx_extracted_charges_bill", "bill_id"),
        Index("idx_extracted_charges_flagged", "is_flagged"),
    )


class BillAnalysis(Base):
    """Analysis results for an uploaded bill."""

    __tablename__ = "bill_analyses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="CASCADE"), nullable=False, unique=True)

    # Summary metrics
    total_charges = Column(Numeric(12, 2))
    total_line_items = Column(Integer)
    flagged_line_items = Column(Integer, default=0)
    total_flagged_amount = Column(Numeric(12, 2))
    potential_savings_low = Column(Numeric(12, 2))
    potential_savings_high = Column(Numeric(12, 2))

    # Scoring
    overall_risk_score = Column(Numeric(5, 2))  # 0-10
    risk_tier = Column(String(20))  # low, medium, high

    # Detailed findings (JSONB for flexibility)
    findings = Column(JSONB)  # List of specific issues found
    recommendations = Column(JSONB)  # Suggested actions

    # GFE comparison (if provided)
    gfe_total = Column(Numeric(12, 2))
    gfe_variance = Column(Numeric(12, 2))
    gfe_variance_percent = Column(Numeric(5, 2))
    gfe_findings = Column(JSONB)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    bill = relationship("UploadedBill", back_populates="analysis")

    __table_args__ = (Index("idx_bill_analyses_bill", "bill_id"),)


class DisputeLetter(Base):
    """Generated dispute/appeal letters."""

    __tablename__ = "dispute_letters"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="CASCADE"), nullable=False)

    letter_type = Column(String(50), nullable=False)  # overcharge, billing_error, insurance_appeal, gfe_dispute
    title = Column(String(255))
    content = Column(Text, nullable=False)

    # Tracking
    created_at = Column(DateTime, default=datetime.utcnow)
    downloaded_at = Column(DateTime)
    sent_at = Column(DateTime)

    # Response tracking
    response_received = Column(Boolean, default=False)
    response_date = Column(Date)
    response_notes = Column(Text)
    outcome = Column(String(50))  # pending, resolved_full, resolved_partial, denied

    bill = relationship("UploadedBill", back_populates="dispute_letters")

    __table_args__ = (Index("idx_dispute_letters_bill", "bill_id"),)


# =============================================================================
# PAYMENT & CASE ACTIVATION MODELS
# =============================================================================


class PaymentMethod(Base):
    """Stored payment method (Stripe payment method reference)."""

    __tablename__ = "payment_methods"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # Stripe references (never store raw card numbers)
    stripe_payment_method_id = Column(String(255), nullable=False)  # pm_xxx
    stripe_customer_id = Column(String(255), nullable=False)  # cus_xxx

    # Card display info (safe to store)
    card_last_four = Column(String(4))
    card_brand = Column(String(20))  # visa, mastercard, amex, discover
    card_exp_month = Column(Integer)
    card_exp_year = Column(Integer)

    # Status
    is_default = Column(Boolean, default=True)
    is_active = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="payment_methods")
    transactions = relationship("PaymentTransaction", back_populates="payment_method")

    __table_args__ = (
        Index("idx_payment_methods_user", "user_id"),
        Index("idx_payment_methods_stripe", "stripe_payment_method_id"),
    )


class PaymentTransaction(Base):
    """Record of all payment transactions (deposits, fees, refunds)."""

    __tablename__ = "payment_transactions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    payment_method_id = Column(UUID(as_uuid=True), ForeignKey("payment_methods.id"))

    # Transaction details
    transaction_type = Column(String(30), nullable=False)  # deposit, success_fee, refund, affirm_payout
    amount = Column(Numeric(10, 2), nullable=False)
    currency = Column(String(3), default="usd")
    description = Column(Text)

    # Stripe references
    stripe_payment_intent_id = Column(String(255))  # pi_xxx
    stripe_charge_id = Column(String(255))  # ch_xxx

    # Affirm references (if BNPL payment)
    affirm_checkout_id = Column(String(255))
    affirm_charge_id = Column(String(255))
    is_affirm_payment = Column(Boolean, default=False)

    # Status
    status = Column(String(20), default="pending")  # pending, succeeded, failed, refunded
    failure_reason = Column(Text)

    # Extra data
    extra_data = Column(JSONB)  # Additional transaction data

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="transactions")
    payment_method = relationship("PaymentMethod", back_populates="transactions")

    __table_args__ = (
        Index("idx_payment_transactions_user", "user_id"),
        Index("idx_payment_transactions_status", "status"),
        Index("idx_payment_transactions_type", "transaction_type"),
    )


class POADocument(Base):
    """Limited Power of Attorney document for medical billing advocacy."""

    __tablename__ = "poa_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="CASCADE"), nullable=False)

    # Document content
    document_version = Column(String(10), default="1.0")
    document_text = Column(Text, nullable=False)  # Full legal text that was signed

    # Signature capture (for legal validity)
    signature_data = Column(Text)  # Base64 encoded PNG of signature
    signature_ip_address = Column(String(45))  # IPv4 or IPv6
    signature_user_agent = Column(Text)
    signed_at = Column(DateTime)

    # Provider information (from the bill)
    provider_name = Column(String(255))
    provider_address = Column(Text)
    account_number = Column(String(100))

    # Patient information
    patient_name = Column(String(255))
    patient_address = Column(Text)

    # Validity period
    effective_date = Column(Date)
    expiration_date = Column(Date)

    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="poa_documents")
    bill = relationship("UploadedBill", back_populates="poa_document")

    __table_args__ = (
        Index("idx_poa_documents_user", "user_id"),
        Index("idx_poa_documents_bill", "bill_id"),
    )


class CaseActivation(Base):
    """Activated dispute case with payment authorization."""

    __tablename__ = "case_activations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="CASCADE"), nullable=False, unique=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    payment_method_id = Column(UUID(as_uuid=True), ForeignKey("payment_methods.id"))
    poa_document_id = Column(UUID(as_uuid=True), ForeignKey("poa_documents.id"))

    # Deposit tracking
    deposit_amount = Column(Numeric(10, 2), default=49.00)
    deposit_transaction_id = Column(UUID(as_uuid=True), ForeignKey("payment_transactions.id"))
    deposit_status = Column(String(20), default="pending")  # pending, paid, refunded, credited

    # Fee authorization
    authorized_fee_percent = Column(Numeric(5, 2), default=25.00)
    max_fee_amount = Column(Numeric(10, 2), default=2000.00)
    fee_authorization_text = Column(Text)  # The exact text user agreed to

    # Case status
    status = Column(String(20), default="active")  # active, won, lost, cancelled
    activated_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime)

    # Outcome tracking (populated when case resolves)
    original_bill_amount = Column(Numeric(12, 2))
    final_bill_amount = Column(Numeric(12, 2))
    savings_amount = Column(Numeric(12, 2))
    savings_proof_path = Column(Text)  # Path to revised bill document

    # Success fee (calculated when case won)
    success_fee_amount = Column(Numeric(10, 2))
    success_fee_transaction_id = Column(UUID(as_uuid=True), ForeignKey("payment_transactions.id"))
    success_fee_status = Column(String(20))  # pending, paid, affirm_pending, affirm_paid

    # Affirm payment plan (if used)
    used_affirm = Column(Boolean, default=False)
    affirm_loan_id = Column(String(255))

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="case_activations")
    bill = relationship("UploadedBill", back_populates="case_activation")
    payment_method = relationship("PaymentMethod")
    poa_document = relationship("POADocument")
    deposit_transaction = relationship("PaymentTransaction", foreign_keys=[deposit_transaction_id])
    success_fee_transaction = relationship("PaymentTransaction", foreign_keys=[success_fee_transaction_id])

    __table_args__ = (
        Index("idx_case_activations_user", "user_id"),
        Index("idx_case_activations_bill", "bill_id"),
        Index("idx_case_activations_status", "status"),
    )


# =============================================================================
# BACKGROUND TASK TRACKING
# =============================================================================


class TaskStatus(Base):
    """Track background Celery task status and results."""

    __tablename__ = "task_statuses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    celery_task_id = Column(String(255), nullable=False, unique=True)  # Celery task UUID

    # Task metadata
    task_name = Column(String(100), nullable=False)  # e.g., "audit_tasks.run_bill_autopsy"
    task_type = Column(String(50), nullable=False)  # audit, ingest, scout, economy
    queue = Column(String(50))  # user_facing, heavy_data

    # Related entities (optional, depending on task type)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    bill_id = Column(UUID(as_uuid=True), ForeignKey("uploaded_bills.id", ondelete="SET NULL"))
    hospital_id = Column(UUID(as_uuid=True), ForeignKey("hospitals.id", ondelete="SET NULL"))

    # Status tracking
    status = Column(String(20), default="pending")  # pending, running, completed, failed, revoked
    progress = Column(Integer, default=0)  # 0-100 percent
    progress_message = Column(Text)  # Current step description

    # Timing
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime)
    completed_at = Column(DateTime)

    # Results
    result = Column(JSONB)  # Task result data (success case)
    error_message = Column(Text)  # Error details (failure case)
    error_traceback = Column(Text)  # Full traceback for debugging

    # Retry tracking
    retry_count = Column(Integer, default=0)
    max_retries = Column(Integer, default=3)

    __table_args__ = (
        Index("idx_task_statuses_celery_id", "celery_task_id"),
        Index("idx_task_statuses_status", "status"),
        Index("idx_task_statuses_user", "user_id"),
        Index("idx_task_statuses_bill", "bill_id"),
        Index("idx_task_statuses_type", "task_type"),
    )


class EconomicIndicator(Base):
    """Economic indicators for recession-adjusted pricing."""

    __tablename__ = "economic_indicators"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    # Indicator metadata
    indicator_code = Column(String(50), nullable=False)  # e.g., UNRATE, CPIMEDSL
    indicator_name = Column(String(255), nullable=False)
    source = Column(String(50), default="FRED")  # FRED, BLS, etc.

    # Data
    value = Column(Numeric(12, 4))
    date = Column(Date, nullable=False)
    previous_value = Column(Numeric(12, 4))
    change_percent = Column(Numeric(8, 4))

    # Interpretation
    economic_signal = Column(String(20))  # expansion, contraction, stable

    created_at = Column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        Index("idx_economic_indicators_code_date", "indicator_code", "date"),
    )
