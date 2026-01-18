"""Adapter for CMS-standard JSON MRF format."""

import json
from pathlib import Path
from typing import Iterator, Optional
from decimal import Decimal

from app.ingestion.adapters.base import BaseAdapter, NormalizedRate


class CMSJsonAdapter(BaseAdapter):
    """
    Parser for CMS-standard hospital price transparency JSON files.

    Expected structure (simplified):
    {
        "hospital_name": "...",
        "last_updated_on": "YYYY-MM-DD",
        "standard_charge_information": [
            {
                "description": "...",
                "code_information": [
                    {"code": "12345", "type": "CPT"}
                ],
                "standard_charges": [
                    {
                        "setting": "outpatient",
                        "payers_information": [
                            {
                                "payer_name": "...",
                                "plan_name": "...",
                                "standard_charge_dollar": 1234.56,
                                "standard_charge_methodology": "negotiated"
                            }
                        ],
                        "gross_charge": 5000.00,
                        "discounted_cash_price": 2000.00,
                        "minimum": 1500.00,
                        "maximum": 3000.00
                    }
                ]
            }
        ]
    }
    """

    name = "cms_standard_json"

    def can_handle(self, file_path: str, content_sample: bytes) -> bool:
        """Check if file is CMS-standard JSON format."""
        try:
            # Check file extension
            if not file_path.lower().endswith(".json"):
                return False

            # Try to decode and check for expected keys
            sample_str = content_sample.decode("utf-8", errors="ignore")

            # Look for CMS-specific keys
            cms_indicators = [
                "standard_charge_information",
                "hospital_name",
                "standard_charges",
            ]

            return any(indicator in sample_str for indicator in cms_indicators)
        except Exception:
            return False

    def parse(self, file_path: str) -> Iterator[NormalizedRate]:
        """Parse CMS JSON file and yield normalized rates."""
        self.logger.info("starting_parse", file_path=file_path)

        try:
            with open(file_path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except json.JSONDecodeError as e:
            self.logger.error("json_decode_error", error=str(e))
            self.stats["records_failed"] += 1
            return

        # Get standard charge items
        items = data.get("standard_charge_information", [])

        if not items:
            # Try alternative key names
            items = data.get("charges", data.get("items", []))

        self.logger.info("found_items", count=len(items))

        for item in items:
            self.stats["records_read"] += 1

            try:
                yield from self._parse_item(item)
                self.stats["records_parsed"] += 1
            except Exception as e:
                self.logger.warning("item_parse_error", error=str(e))
                self.stats["records_failed"] += 1

    def _parse_item(self, item: dict) -> Iterator[NormalizedRate]:
        """Parse a single charge item."""
        description = item.get("description", "")

        # Get procedure codes
        code_info = item.get("code_information", [])
        if not code_info:
            # Try alternative formats
            code = item.get("code", item.get("procedure_code", ""))
            code_type = item.get("code_type", item.get("type", ""))
            if code:
                code_info = [{"code": code, "type": code_type}]

        # Get standard charges
        charges = item.get("standard_charges", [])
        if not charges:
            # Item-level pricing (flat structure)
            charges = [item]

        for code_entry in code_info:
            raw_code = str(code_entry.get("code", ""))
            raw_type = str(code_entry.get("type", ""))
            code, code_type = self.normalize_code(raw_code, raw_type)

            if not code:
                continue

            for charge in charges:
                setting = charge.get("setting", "")
                billing_class = charge.get("billing_class", "facility")

                # Extract cash prices
                gross_charge = self.parse_currency(charge.get("gross_charge"))
                discounted_cash = self.parse_currency(
                    charge.get("discounted_cash_price", charge.get("cash_price"))
                )
                minimum = self.parse_currency(charge.get("minimum", charge.get("min")))
                maximum = self.parse_currency(charge.get("maximum", charge.get("max")))

                # Yield cash price record if available
                if gross_charge or discounted_cash:
                    yield NormalizedRate(
                        procedure_code=code,
                        code_type=code_type,
                        description=description,
                        gross_charge=gross_charge,
                        discounted_cash_price=discounted_cash,
                        minimum_rate=minimum,
                        maximum_rate=maximum,
                        billing_class=billing_class,
                        setting=setting,
                        raw_code=raw_code,
                        raw_description=description,
                    )

                # Process payer-specific rates
                payers_info = charge.get("payers_information", [])
                if not payers_info:
                    payers_info = charge.get("payer_information", [])

                for payer in payers_info:
                    payer_name = payer.get("payer_name", "")
                    plan_name = payer.get("plan_name", "")

                    # Get the negotiated rate
                    rate = self.parse_currency(
                        payer.get("standard_charge_dollar")
                        or payer.get("negotiated_rate")
                        or payer.get("rate")
                    )

                    if not rate:
                        continue

                    rate_type = payer.get(
                        "standard_charge_methodology",
                        payer.get("methodology", "negotiated"),
                    )

                    yield NormalizedRate(
                        procedure_code=code,
                        code_type=code_type,
                        description=description,
                        negotiated_rate=rate,
                        payer_name=payer_name,
                        plan_name=plan_name,
                        billing_class=billing_class,
                        setting=setting,
                        rate_type=rate_type,
                        raw_code=raw_code,
                        raw_description=description,
                        raw_payer_name=payer_name,
                    )
