"""Base adapter class for MRF parsing."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from decimal import Decimal
from typing import Iterator, Optional
import structlog

logger = structlog.get_logger()


@dataclass
class NormalizedRate:
    """Standardized rate record from any MRF format."""

    # Procedure identification
    procedure_code: str
    code_type: str  # CPT, HCPCS, DRG, etc.
    description: Optional[str] = None

    # Pricing
    gross_charge: Optional[Decimal] = None
    discounted_cash_price: Optional[Decimal] = None
    negotiated_rate: Optional[Decimal] = None
    minimum_rate: Optional[Decimal] = None
    maximum_rate: Optional[Decimal] = None

    # Payer information (for negotiated rates)
    payer_name: Optional[str] = None
    plan_name: Optional[str] = None

    # Classification
    billing_class: Optional[str] = None  # facility, professional
    setting: Optional[str] = None  # inpatient, outpatient
    rate_type: Optional[str] = None  # negotiated, derived, fee_schedule

    # Raw values for debugging
    raw_code: Optional[str] = None
    raw_description: Optional[str] = None
    raw_payer_name: Optional[str] = None


class BaseAdapter(ABC):
    """Abstract base class for MRF format adapters."""

    name: str = "base"

    def __init__(self):
        self.logger = logger.bind(adapter=self.name)
        self.stats = {
            "records_read": 0,
            "records_parsed": 0,
            "records_failed": 0,
            "warnings": [],
        }

    @abstractmethod
    def can_handle(self, file_path: str, content_sample: bytes) -> bool:
        """
        Check if this adapter can handle the given file.

        Args:
            file_path: Path to the MRF file
            content_sample: First 4KB of file content for probing

        Returns:
            True if this adapter can parse the file
        """
        pass

    @abstractmethod
    def parse(self, file_path: str) -> Iterator[NormalizedRate]:
        """
        Parse the MRF file and yield normalized rate records.

        Args:
            file_path: Path to the MRF file

        Yields:
            NormalizedRate objects for each price record
        """
        pass

    def normalize_code(self, code: str, code_type: str) -> tuple[str, str]:
        """
        Normalize procedure code format.

        Args:
            code: Raw procedure code
            code_type: Claimed code type

        Returns:
            Tuple of (normalized_code, normalized_code_type)
        """
        if not code:
            return "", ""

        code = str(code).strip().upper()

        # Remove common prefixes
        for prefix in ["CPT:", "HCPCS:", "DRG:", "MS-DRG:"]:
            if code.startswith(prefix):
                code = code[len(prefix):].strip()
                break

        # Detect code type if not provided
        if not code_type:
            if code.isdigit() and len(code) == 5:
                code_type = "CPT"
            elif code[0].isalpha() and len(code) == 5:
                code_type = "HCPCS"
            elif code.isdigit() and len(code) == 3:
                code_type = "DRG"
            else:
                code_type = "UNKNOWN"

        return code, code_type.upper()

    def parse_currency(self, value: any) -> Optional[Decimal]:
        """
        Parse a currency value to Decimal.

        Handles: "$1,234.56", "1234.56", 1234.56, "N/A", None, etc.
        """
        if value is None:
            return None

        if isinstance(value, (int, float)):
            if value <= 0:
                return None
            return Decimal(str(value))

        if isinstance(value, Decimal):
            return value if value > 0 else None

        # String handling
        value = str(value).strip()

        # Check for non-numeric indicators
        invalid_indicators = ["n/a", "na", "call", "varies", "contact", "tbd", "-", ""]
        if value.lower() in invalid_indicators:
            return None

        try:
            # Remove currency symbols and commas
            cleaned = value.replace("$", "").replace(",", "").strip()
            result = Decimal(cleaned)
            return result if result > 0 else None
        except Exception:
            self.logger.warning("failed_to_parse_currency", value=value)
            return None

    def get_stats(self) -> dict:
        """Return parsing statistics."""
        return self.stats.copy()
