"""Adapter for CMS-standard CSV MRF format."""

import csv
from pathlib import Path
from typing import Iterator, Optional
from decimal import Decimal

from app.ingestion.adapters.base import BaseAdapter, NormalizedRate


class CMSCsvAdapter(BaseAdapter):
    """
    Parser for CMS-standard hospital price transparency CSV files.

    Expected columns (may vary):
    - description
    - code | procedure_code
    - code_type | type
    - gross_charge
    - discounted_cash_price | cash_price
    - payer_name | payer
    - plan_name | plan
    - standard_charge | negotiated_rate | rate
    - setting
    - billing_class
    """

    name = "cms_standard_csv"

    # Common column name mappings
    COLUMN_MAPPINGS = {
        "code": ["code", "procedure_code", "cpt", "cpt_code", "hcpcs", "hcpcs_code", "billing_code"],
        "code_type": ["code_type", "type", "code type"],
        "description": ["description", "desc", "procedure_description", "procedure", "service"],
        "gross_charge": ["gross_charge", "gross charge", "gross", "charge"],
        "discounted_cash": ["discounted_cash_price", "discounted_cash", "cash_price", "cash", "self_pay", "self pay"],
        "payer_name": ["payer_name", "payer", "insurance", "insurer", "payor"],
        "plan_name": ["plan_name", "plan", "product"],
        "negotiated_rate": ["standard_charge", "negotiated_rate", "rate", "negotiated", "allowed_amount"],
        "setting": ["setting", "patient_class", "inpatient_outpatient"],
        "billing_class": ["billing_class", "billing class", "rev_code"],
        "minimum": ["minimum", "min", "min_rate"],
        "maximum": ["maximum", "max", "max_rate"],
    }

    def can_handle(self, file_path: str, content_sample: bytes) -> bool:
        """Check if file is CSV format with expected columns."""
        try:
            # Check file extension
            if not file_path.lower().endswith(".csv"):
                return False

            # Try to decode and check for expected columns
            sample_str = content_sample.decode("utf-8", errors="ignore")
            first_line = sample_str.split("\n")[0].lower()

            # Look for common column indicators
            indicators = ["code", "charge", "price", "payer", "description"]
            matches = sum(1 for ind in indicators if ind in first_line)

            return matches >= 2
        except Exception:
            return False

    def parse(self, file_path: str) -> Iterator[NormalizedRate]:
        """Parse CSV file and yield normalized rates."""
        self.logger.info("starting_parse", file_path=file_path)

        try:
            with open(file_path, "r", encoding="utf-8-sig") as f:
                # Detect delimiter
                sample = f.read(4096)
                f.seek(0)

                dialect = csv.Sniffer().sniff(sample, delimiters=",\t|;")
                reader = csv.DictReader(f, dialect=dialect)

                # Normalize header names
                if reader.fieldnames:
                    column_map = self._map_columns(reader.fieldnames)
                    self.logger.info("column_mapping", mapping=column_map)
                else:
                    self.logger.error("no_headers_found")
                    return

                for row in reader:
                    self.stats["records_read"] += 1

                    try:
                        rate = self._parse_row(row, column_map)
                        if rate:
                            yield rate
                            self.stats["records_parsed"] += 1
                    except Exception as e:
                        self.logger.warning("row_parse_error", error=str(e))
                        self.stats["records_failed"] += 1

        except Exception as e:
            self.logger.error("csv_parse_error", error=str(e))

    def _map_columns(self, headers: list[str]) -> dict[str, str]:
        """Map actual column names to standardized names."""
        column_map = {}
        headers_lower = [h.lower().strip() for h in headers]

        for standard_name, variants in self.COLUMN_MAPPINGS.items():
            for variant in variants:
                if variant in headers_lower:
                    idx = headers_lower.index(variant)
                    column_map[standard_name] = headers[idx]
                    break

        return column_map

    def _get_value(self, row: dict, column_map: dict, key: str) -> Optional[str]:
        """Get a value from the row using the column mapping."""
        col_name = column_map.get(key)
        if col_name and col_name in row:
            val = row[col_name]
            return val.strip() if val else None
        return None

    def _parse_row(self, row: dict, column_map: dict) -> Optional[NormalizedRate]:
        """Parse a single CSV row into a NormalizedRate."""
        # Get procedure code
        raw_code = self._get_value(row, column_map, "code") or ""
        raw_type = self._get_value(row, column_map, "code_type") or ""

        code, code_type = self.normalize_code(raw_code, raw_type)
        if not code:
            return None

        description = self._get_value(row, column_map, "description")

        # Parse prices
        gross_charge = self.parse_currency(self._get_value(row, column_map, "gross_charge"))
        discounted_cash = self.parse_currency(self._get_value(row, column_map, "discounted_cash"))
        negotiated_rate = self.parse_currency(self._get_value(row, column_map, "negotiated_rate"))
        minimum = self.parse_currency(self._get_value(row, column_map, "minimum"))
        maximum = self.parse_currency(self._get_value(row, column_map, "maximum"))

        # Skip if no pricing data
        if not any([gross_charge, discounted_cash, negotiated_rate]):
            return None

        payer_name = self._get_value(row, column_map, "payer_name")
        plan_name = self._get_value(row, column_map, "plan_name")
        setting = self._get_value(row, column_map, "setting")
        billing_class = self._get_value(row, column_map, "billing_class") or "facility"

        return NormalizedRate(
            procedure_code=code,
            code_type=code_type,
            description=description,
            gross_charge=gross_charge,
            discounted_cash_price=discounted_cash,
            negotiated_rate=negotiated_rate,
            minimum_rate=minimum,
            maximum_rate=maximum,
            payer_name=payer_name,
            plan_name=plan_name,
            billing_class=billing_class,
            setting=setting,
            raw_code=raw_code,
            raw_description=description,
            raw_payer_name=payer_name,
        )
