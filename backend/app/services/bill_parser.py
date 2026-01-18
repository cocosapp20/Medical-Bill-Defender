"""Bill parser for extracting structured data from OCR text."""

import re
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal, InvalidOperation
from typing import Optional

import structlog

logger = structlog.get_logger()


@dataclass
class ParsedCharge:
    """A single line item charge extracted from a bill."""

    line_number: int
    description: str
    procedure_code: Optional[str] = None
    code_type: Optional[str] = None  # CPT, HCPCS, DRG
    revenue_code: Optional[str] = None
    quantity: int = 1
    unit_price: Optional[Decimal] = None
    total_price: Optional[Decimal] = None
    service_date: Optional[date] = None
    raw_text: str = ""
    confidence: float = 0.0


@dataclass
class ParsedBillData:
    """Structured data extracted from a medical bill."""

    # Provider information
    provider_name: Optional[str] = None
    provider_address: Optional[str] = None

    # Dates
    service_date: Optional[date] = None
    statement_date: Optional[date] = None

    # Account info
    account_number: Optional[str] = None
    patient_name: Optional[str] = None

    # Financial summary
    total_billed: Optional[Decimal] = None
    insurance_paid: Optional[Decimal] = None
    adjustments: Optional[Decimal] = None
    patient_responsibility: Optional[Decimal] = None

    # Line items
    charges: list[ParsedCharge] = field(default_factory=list)

    # Parsing metadata
    raw_text: str = ""
    parse_confidence: float = 0.0
    warnings: list[str] = field(default_factory=list)


class BillParser:
    """Parser for extracting structured data from medical bill text."""

    # Common procedure code patterns
    CPT_PATTERN = re.compile(r'\b(\d{5})\b')
    HCPCS_PATTERN = re.compile(r'\b([A-Z]\d{4})\b')
    REVENUE_CODE_PATTERN = re.compile(r'\b(0\d{3})\b')

    # Date patterns (various formats)
    DATE_PATTERNS = [
        re.compile(r'(\d{1,2})[/\-](\d{1,2})[/\-](\d{4})'),  # MM/DD/YYYY
        re.compile(r'(\d{1,2})[/\-](\d{1,2})[/\-](\d{2})'),   # MM/DD/YY
        re.compile(r'(\w{3,9})\s+(\d{1,2}),?\s+(\d{4})'),     # Month DD, YYYY
    ]

    # Amount pattern
    AMOUNT_PATTERN = re.compile(r'\$?\s*([\d,]+\.?\d{0,2})')

    # Common provider name indicators
    PROVIDER_INDICATORS = [
        'hospital', 'medical center', 'clinic', 'health', 'healthcare',
        'physicians', 'associates', 'surgery center', 'imaging',
    ]

    # Common section headers
    SECTION_HEADERS = {
        'charges': ['charges', 'services', 'description', 'procedure'],
        'totals': ['total', 'amount due', 'balance', 'patient responsibility'],
        'insurance': ['insurance', 'paid', 'adjustment', 'coverage'],
    }

    def parse(self, raw_text: str) -> ParsedBillData:
        """
        Parse raw OCR text into structured bill data.

        Args:
            raw_text: The raw text from OCR

        Returns:
            ParsedBillData with extracted information
        """
        result = ParsedBillData(raw_text=raw_text)

        if not raw_text or len(raw_text.strip()) < 50:
            result.warnings.append("Insufficient text for parsing")
            return result

        logger.info("Parsing bill text", text_length=len(raw_text))

        # Normalize text
        lines = self._normalize_text(raw_text)

        # Extract different components
        result.provider_name = self._extract_provider_name(lines)
        result.provider_address = self._extract_address(lines)
        result.account_number = self._extract_account_number(lines)

        # Extract dates
        dates = self._extract_dates(raw_text)
        if dates:
            result.service_date = dates[0]
            if len(dates) > 1:
                result.statement_date = dates[1]

        # Extract line items (charges)
        result.charges = self._extract_charges(lines)

        # Extract financial summary
        totals = self._extract_totals(lines)
        result.total_billed = totals.get('total_billed')
        result.insurance_paid = totals.get('insurance_paid')
        result.adjustments = totals.get('adjustments')
        result.patient_responsibility = totals.get('patient_responsibility')

        # Calculate confidence score
        result.parse_confidence = self._calculate_confidence(result)

        logger.info(
            "Bill parsing complete",
            provider=result.provider_name,
            charges_found=len(result.charges),
            total_billed=str(result.total_billed) if result.total_billed else None,
            confidence=result.parse_confidence,
        )

        return result

    def _normalize_text(self, text: str) -> list[str]:
        """Normalize and split text into lines."""
        # Replace common OCR artifacts
        text = text.replace('|', 'I')
        text = text.replace('0', 'O').replace('O', '0')  # Context-dependent

        # Split into lines and clean up
        lines = []
        for line in text.split('\n'):
            line = line.strip()
            if line:
                lines.append(line)

        return lines

    def _extract_provider_name(self, lines: list[str]) -> Optional[str]:
        """Extract the provider/hospital name from the bill."""
        # Usually in the first few lines
        for line in lines[:10]:
            line_lower = line.lower()
            for indicator in self.PROVIDER_INDICATORS:
                if indicator in line_lower:
                    # Clean up the name
                    name = line.strip()
                    # Remove common prefixes/suffixes
                    name = re.sub(r'^(statement from|bill from|invoice from)\s*', '', name, flags=re.I)
                    if len(name) > 3:
                        return name

        # Fallback: first line that looks like a name (capitalized, reasonable length)
        for line in lines[:5]:
            if re.match(r'^[A-Z][A-Za-z\s&\-\.]+$', line) and 10 < len(line) < 100:
                return line

        return None

    def _extract_address(self, lines: list[str]) -> Optional[str]:
        """Extract provider address."""
        address_parts = []

        # Look for address pattern in first 15 lines
        for i, line in enumerate(lines[:15]):
            # Check for street address
            if re.search(r'\d+\s+\w+\s+(street|st|avenue|ave|road|rd|drive|dr|blvd|way|lane|ln)', line, re.I):
                address_parts.append(line)
                # Check next line for city, state, zip
                if i + 1 < len(lines):
                    next_line = lines[i + 1]
                    if re.search(r'[A-Z]{2}\s+\d{5}', next_line):
                        address_parts.append(next_line)
                break

            # Check for city, state, zip pattern
            if re.search(r'\b[A-Z][a-z]+,?\s+[A-Z]{2}\s+\d{5}(-\d{4})?', line):
                address_parts.append(line)
                break

        return ' | '.join(address_parts) if address_parts else None

    def _extract_account_number(self, lines: list[str]) -> Optional[str]:
        """Extract account or invoice number."""
        patterns = [
            r'account\s*#?\s*:?\s*(\w+)',
            r'invoice\s*#?\s*:?\s*(\w+)',
            r'statement\s*#?\s*:?\s*(\w+)',
            r'patient\s*id\s*:?\s*(\w+)',
            r'acct\s*:?\s*(\w+)',
        ]

        text = ' '.join(lines[:20])
        for pattern in patterns:
            match = re.search(pattern, text, re.I)
            if match:
                return match.group(1)

        return None

    def _extract_dates(self, text: str) -> list[date]:
        """Extract dates from the text."""
        dates = []

        for pattern in self.DATE_PATTERNS:
            for match in pattern.finditer(text):
                try:
                    groups = match.groups()
                    if len(groups) == 3:
                        # Handle different formats
                        if groups[0].isalpha():
                            # Month name format
                            month_str = groups[0]
                            day = int(groups[1])
                            year = int(groups[2])
                            month = self._month_to_number(month_str)
                        else:
                            month = int(groups[0])
                            day = int(groups[1])
                            year = int(groups[2])
                            if year < 100:
                                year += 2000 if year < 50 else 1900

                        if 1 <= month <= 12 and 1 <= day <= 31 and 1900 <= year <= 2100:
                            dates.append(date(year, month, day))
                except (ValueError, TypeError):
                    continue

        # Remove duplicates and sort
        dates = list(set(dates))
        dates.sort()

        return dates

    def _month_to_number(self, month_str: str) -> int:
        """Convert month name to number."""
        months = {
            'jan': 1, 'january': 1,
            'feb': 2, 'february': 2,
            'mar': 3, 'march': 3,
            'apr': 4, 'april': 4,
            'may': 5,
            'jun': 6, 'june': 6,
            'jul': 7, 'july': 7,
            'aug': 8, 'august': 8,
            'sep': 9, 'september': 9,
            'oct': 10, 'october': 10,
            'nov': 11, 'november': 11,
            'dec': 12, 'december': 12,
        }
        return months.get(month_str.lower()[:3], 0)

    def _extract_charges(self, lines: list[str]) -> list[ParsedCharge]:
        """Extract line item charges from the bill."""
        charges = []
        in_charges_section = False
        line_number = 0

        for line in lines:
            line_lower = line.lower()

            # Detect charges section
            if any(header in line_lower for header in self.SECTION_HEADERS['charges']):
                in_charges_section = True
                continue

            # Detect end of charges section
            if in_charges_section and any(header in line_lower for header in self.SECTION_HEADERS['totals']):
                in_charges_section = False
                continue

            # Try to parse line as a charge
            if in_charges_section or self._looks_like_charge(line):
                charge = self._parse_charge_line(line, line_number)
                if charge:
                    line_number += 1
                    charges.append(charge)

        # If no charges found in section, try to find any lines that look like charges
        if not charges:
            for line in lines:
                if self._looks_like_charge(line):
                    charge = self._parse_charge_line(line, line_number)
                    if charge:
                        line_number += 1
                        charges.append(charge)

        return charges

    def _looks_like_charge(self, line: str) -> bool:
        """Check if a line looks like a charge line item."""
        # Must have at least one amount
        amounts = self.AMOUNT_PATTERN.findall(line)
        if not amounts:
            return False

        # Should have a description (some text that's not just numbers)
        text_only = re.sub(r'[\d\$\.,\-]', '', line)
        if len(text_only.strip()) < 5:
            return False

        # Should not be a header or total line
        line_lower = line.lower()
        skip_words = ['total', 'subtotal', 'balance', 'page', 'date', 'account']
        if any(word in line_lower for word in skip_words):
            return False

        return True

    def _parse_charge_line(self, line: str, line_number: int) -> Optional[ParsedCharge]:
        """Parse a single charge line into a ParsedCharge object."""
        # Find amounts in the line
        amounts = []
        for match in self.AMOUNT_PATTERN.finditer(line):
            try:
                amount_str = match.group(1).replace(',', '')
                amount = Decimal(amount_str)
                if amount > 0:
                    amounts.append(amount)
            except (InvalidOperation, ValueError):
                continue

        if not amounts:
            return None

        # Find procedure codes
        cpt_match = self.CPT_PATTERN.search(line)
        hcpcs_match = self.HCPCS_PATTERN.search(line)
        revenue_match = self.REVENUE_CODE_PATTERN.search(line)

        procedure_code = None
        code_type = None

        if cpt_match:
            procedure_code = cpt_match.group(1)
            code_type = "CPT"
        elif hcpcs_match:
            procedure_code = hcpcs_match.group(1)
            code_type = "HCPCS"

        revenue_code = revenue_match.group(1) if revenue_match else None

        # Extract description (text before amounts)
        description = line
        # Remove amounts and codes from description
        description = self.AMOUNT_PATTERN.sub('', description)
        description = self.CPT_PATTERN.sub('', description)
        description = self.HCPCS_PATTERN.sub('', description)
        description = re.sub(r'\$', '', description)
        description = ' '.join(description.split())  # Normalize whitespace

        if len(description) < 3:
            description = "Unknown charge"

        # Determine unit price and total
        total_price = amounts[-1] if amounts else None
        unit_price = amounts[0] if len(amounts) > 1 else total_price

        # Try to extract quantity
        quantity = 1
        qty_match = re.search(r'\b(\d+)\s*(ea|each|unit|qty)?\b', line, re.I)
        if qty_match and int(qty_match.group(1)) < 100:
            quantity = int(qty_match.group(1))

        return ParsedCharge(
            line_number=line_number,
            description=description.strip(),
            procedure_code=procedure_code,
            code_type=code_type,
            revenue_code=revenue_code,
            quantity=quantity,
            unit_price=unit_price,
            total_price=total_price,
            raw_text=line,
            confidence=0.7 if procedure_code else 0.5,
        )

    def _extract_totals(self, lines: list[str]) -> dict:
        """Extract financial totals from the bill."""
        totals = {}

        patterns = {
            'total_billed': [
                r'total\s+charges?\s*:?\s*\$?([\d,]+\.?\d*)',
                r'gross\s+charges?\s*:?\s*\$?([\d,]+\.?\d*)',
                r'total\s+amount\s*:?\s*\$?([\d,]+\.?\d*)',
            ],
            'insurance_paid': [
                r'insurance\s+paid\s*:?\s*\$?([\d,]+\.?\d*)',
                r'insurance\s+payment\s*:?\s*\$?([\d,]+\.?\d*)',
                r'third\s+party\s+payment\s*:?\s*\$?([\d,]+\.?\d*)',
            ],
            'adjustments': [
                r'adjustments?\s*:?\s*\$?([\d,]+\.?\d*)',
                r'discount\s*:?\s*\$?([\d,]+\.?\d*)',
                r'write[\s-]?off\s*:?\s*\$?([\d,]+\.?\d*)',
            ],
            'patient_responsibility': [
                r'patient\s+responsibility\s*:?\s*\$?([\d,]+\.?\d*)',
                r'amount\s+due\s*:?\s*\$?([\d,]+\.?\d*)',
                r'balance\s+due\s*:?\s*\$?([\d,]+\.?\d*)',
                r'you\s+owe\s*:?\s*\$?([\d,]+\.?\d*)',
                r'pay\s+this\s+amount\s*:?\s*\$?([\d,]+\.?\d*)',
            ],
        }

        text = ' '.join(lines)

        for field, pattern_list in patterns.items():
            for pattern in pattern_list:
                match = re.search(pattern, text, re.I)
                if match:
                    try:
                        amount_str = match.group(1).replace(',', '')
                        totals[field] = Decimal(amount_str)
                        break
                    except (InvalidOperation, ValueError):
                        continue

        return totals

    def _calculate_confidence(self, result: ParsedBillData) -> float:
        """Calculate overall parsing confidence score."""
        scores = []

        # Provider name found
        if result.provider_name:
            scores.append(1.0)
        else:
            scores.append(0.2)

        # Dates found
        if result.service_date:
            scores.append(1.0)
        else:
            scores.append(0.3)

        # Charges found
        if result.charges:
            charge_confidence = sum(c.confidence for c in result.charges) / len(result.charges)
            scores.append(charge_confidence)
        else:
            scores.append(0.1)

        # Totals found
        total_score = 0
        if result.total_billed:
            total_score += 0.5
        if result.patient_responsibility:
            total_score += 0.5
        scores.append(total_score)

        return sum(scores) / len(scores) if scores else 0.0
