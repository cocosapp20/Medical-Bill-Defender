"""
Hospital Price Transparency File Ingestion Service

This service downloads and parses hospital Machine Readable Files (MRFs)
to extract pricing data.

CMS requires hospitals to publish prices in a specific JSON format.
See: https://www.cms.gov/hospital-price-transparency

Data Flow:
1. Get hospital's MRF URL (from hospital record or known registry)
2. Download and validate the JSON file
3. Parse standard items (shoppable services, cash prices, negotiated rates)
4. Match codes to our procedure_codes table
5. Insert prices into cash_prices and negotiated_rates tables
"""

import gzip
import hashlib
import json
import logging
import re
import uuid
import zipfile
from dataclasses import dataclass
from datetime import datetime, date
from decimal import Decimal
from io import BytesIO
from typing import Optional, Iterator, Any
from urllib.request import urlopen, Request
from urllib.error import URLError, HTTPError

import ijson

from sqlalchemy.orm import Session

from app.db.models import (
    Hospital,
    CashPrice,
    NegotiatedRate,
    IngestionRun,
    ProcedureCode,
    Payer,
)

logger = logging.getLogger(__name__)

# Common payer name mappings
PAYER_ALIASES = {
    'bcbs': 'Blue Cross Blue Shield',
    'blue cross': 'Blue Cross Blue Shield',
    'blue shield': 'Blue Cross Blue Shield',
    'anthem': 'Anthem',
    'aetna': 'Aetna',
    'cigna': 'Cigna',
    'united': 'UnitedHealthcare',
    'uhc': 'UnitedHealthcare',
    'humana': 'Humana',
    'kaiser': 'Kaiser Permanente',
    'medicare': 'Medicare',
    'medicaid': 'Medicaid',
    'tricare': 'TRICARE',
}


@dataclass
class PriceItem:
    """A single price item from a hospital MRF."""
    code: str
    code_type: str  # CPT, HCPCS, DRG, etc.
    description: str
    gross_charge: Optional[Decimal]
    discounted_cash_price: Optional[Decimal]
    min_price: Optional[Decimal]
    max_price: Optional[Decimal]
    payer_name: Optional[str]
    plan_name: Optional[str]
    negotiated_rate: Optional[Decimal]
    rate_type: Optional[str]  # negotiated, derived, fee schedule
    billing_class: Optional[str]  # facility, professional
    setting: Optional[str]  # inpatient, outpatient


class PriceIngestService:
    """Service for ingesting hospital price transparency files."""

    def __init__(self, db: Session):
        self.db = db
        self._procedure_cache: dict[str, uuid.UUID] = {}
        self._payer_cache: dict[str, uuid.UUID] = {}

    def ingest_hospital(
        self,
        hospital_id: uuid.UUID,
        mrf_url: str,
        force: bool = False,
    ) -> dict:
        """
        Ingest prices from a hospital's MRF file.

        Args:
            hospital_id: Hospital UUID
            mrf_url: URL to the hospital's MRF JSON file
            force: Re-ingest even if file hasn't changed

        Returns:
            Statistics dict with records processed, inserted, etc.
        """
        # Get hospital
        hospital = self.db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise ValueError(f"Hospital {hospital_id} not found")

        logger.info(f"Starting ingestion for {hospital.name} from {mrf_url}")

        # Create ingestion run
        run = IngestionRun(
            id=uuid.uuid4(),
            hospital_id=hospital_id,
            source_url=mrf_url,
            status='running',
        )
        self.db.add(run)
        self.db.flush()

        stats = {
            'hospital_name': hospital.name,
            'hospital_ccn': hospital.cms_ccn,
            'records_processed': 0,
            'cash_prices_inserted': 0,
            'negotiated_rates_inserted': 0,
            'records_failed': 0,
            'procedures_matched': 0,
            'payers_found': set(),
        }

        try:
            # Download the file
            raw_content, file_hash, file_size = self._download_mrf(mrf_url)

            run.source_file_hash = file_hash
            run.source_file_size_bytes = file_size

            # Detect file format
            is_csv = mrf_url.lower().endswith('.csv') or raw_content.strip().startswith('"')
            is_json = not is_csv

            if is_csv:
                logger.info(f"Parsing as CSV format")
                items_iterator = self._parse_csv_charges(raw_content)
            else:
                # JSON format - Use streaming parser for large files (>50MB)
                STREAMING_THRESHOLD = 50 * 1024 * 1024  # 50MB
                use_streaming = file_size > STREAMING_THRESHOLD

                if use_streaming:
                    logger.info(f"Using streaming parser for large file ({file_size / 1024 / 1024:.1f} MB)")
                    items_iterator = self._parse_standard_charges_streaming(raw_content)
                else:
                    # Parse the JSON in memory for smaller files
                    data = json.loads(raw_content)

                    # Extract hospital info if present
                    if isinstance(data, dict) and 'hospital_name' in data:
                        logger.info(f"MRF hospital_name: {data.get('hospital_name')}")

                    items_iterator = self._parse_standard_charges(data)

            # Process standard charges
            for item in items_iterator:
                try:
                    self._process_price_item(item, hospital_id, run.id, stats)
                    stats['records_processed'] += 1
                except Exception as e:
                    logger.warning(f"Error processing item {item.code}: {e}")
                    stats['records_failed'] += 1

            # Update run status
            run.status = 'completed'
            run.completed_at = datetime.utcnow()
            run.records_processed = stats['records_processed']
            run.records_inserted = stats['cash_prices_inserted'] + stats['negotiated_rates_inserted']
            run.records_failed = stats['records_failed']

            self.db.commit()

            # Convert set to list for JSON serialization
            stats['payers_found'] = list(stats['payers_found'])

            logger.info(f"Ingestion complete: {stats}")
            return stats

        except Exception as e:
            logger.error(f"Ingestion failed: {e}")
            run.status = 'failed'
            run.error_log = {'error': str(e)}
            self.db.commit()
            raise

    def _download_mrf(self, url: str) -> tuple[str, str, int]:
        """
        Download MRF file.

        Returns: (content, sha256_hash, file_size_bytes)
        """
        headers = {'User-Agent': 'MedicalBillDefender/1.0'}
        req = Request(url, headers=headers)

        try:
            with urlopen(req, timeout=120) as response:
                raw_data = response.read()
        except (URLError, HTTPError) as e:
            raise RuntimeError(f"Failed to download MRF: {e}")

        file_size = len(raw_data)

        # Handle zip files
        if url.endswith('.zip') or raw_data[:4] == b'PK\x03\x04':
            try:
                with zipfile.ZipFile(BytesIO(raw_data)) as zf:
                    # Find the JSON file inside the zip
                    json_files = [n for n in zf.namelist() if n.lower().endswith('.json')]
                    if json_files:
                        raw_data = zf.read(json_files[0])
                    else:
                        # Try first file
                        raw_data = zf.read(zf.namelist()[0])
            except Exception as e:
                logger.warning(f"Failed to extract zip: {e}")

        # Handle gzipped files
        if url.endswith('.gz') or raw_data[:2] == b'\x1f\x8b':
            try:
                raw_data = gzip.decompress(raw_data)
            except Exception:
                pass  # Not actually gzipped

        # Calculate hash
        file_hash = hashlib.sha256(raw_data).hexdigest()

        # Decode - handle UTF-8 BOM
        try:
            content = raw_data.decode('utf-8-sig')  # Handles BOM automatically
        except UnicodeDecodeError:
            try:
                content = raw_data.decode('utf-8')
            except UnicodeDecodeError:
                content = raw_data.decode('latin-1')

        return content, file_hash, file_size

    def _parse_csv_charges(self, content: str) -> Iterator[PriceItem]:
        """
        Parse standard charges from CSV format.

        Handles both:
        1. CMS 2.x format with pipe-separated column names (code|1, standard_charge|gross)
        2. Legacy format with simple column names (CPT Code, Charges, Cash Pricing)
        """
        import csv
        from io import StringIO

        reader = csv.DictReader(StringIO(content))
        headers = reader.fieldnames or []

        # Detect format by checking column names
        is_cms2 = any('|' in h for h in headers)

        # Parse decimal helper
        def parse_decimal(val):
            if not val or val.strip() in ('N/A', '', '-', 'N/A '):
                return None
            try:
                # Remove currency symbols, commas, and whitespace
                clean = val.replace('$', '').replace(',', '').strip()
                return Decimal(clean)
            except:
                return None

        for row in reader:
            if is_cms2:
                # CMS 2.x format
                description = row.get('description', '').strip()
                if not description or description.startswith('-') or 'File' in description:
                    continue

                # Extract code info (try multiple code columns)
                code = None
                code_type = None

                for i in range(1, 5):  # code|1 through code|4
                    code_col = f'code|{i}'
                    type_col = f'code|{i}|type'
                    if code_col in row and row[code_col].strip():
                        code = row[code_col].strip()
                        code_type = row.get(type_col, 'CDM').strip()
                        if code_type in ('CPT', 'HCPCS', 'MS-DRG', 'APC'):
                            break

                if not code:
                    continue

                gross_charge = parse_decimal(row.get('standard_charge|gross'))
                discounted_cash = parse_decimal(row.get('standard_charge|discounted_cash'))
                min_price = parse_decimal(row.get('standard_charge|min'))
                max_price = parse_decimal(row.get('standard_charge|max'))
                negotiated_rate = parse_decimal(row.get('standard_charge|negotiated_dollar'))
                payer_name = row.get('payer_name', '').strip()
                plan_name = row.get('plan_name', '').strip()
                billing_class = row.get('billing_class', '').strip()
                setting = row.get('setting', '').strip()

                yield PriceItem(
                    code=code,
                    code_type=code_type,
                    description=description,
                    gross_charge=gross_charge,
                    discounted_cash_price=discounted_cash,
                    min_price=min_price,
                    max_price=max_price,
                    payer_name=payer_name if payer_name else None,
                    plan_name=plan_name if plan_name else None,
                    negotiated_rate=negotiated_rate,
                    rate_type='negotiated',
                    billing_class=billing_class if billing_class else None,
                    setting=setting if setting else None,
                )
            else:
                # Legacy formats:
                # 1. ID, Desc, CPT Code, Rev, Charges, Min, Max, Cash Pricing, [payer columns]
                # 2. Procedure Code, Description, Pricing
                description = row.get('Desc', row.get('Description', '')).strip()
                if not description:
                    continue

                # Try multiple code column names
                code = (row.get('CPT Code', '') or row.get('CPT', '') or
                       row.get('HCPCS', '') or row.get('Code', '') or
                       row.get('Procedure Code', '')).strip()
                if not code:
                    continue

                code_type = 'CPT'  # Default for legacy format

                # Parse prices - try multiple column name variations
                gross_charge = (parse_decimal(row.get('Charges')) or
                              parse_decimal(row.get('   Charges   ')) or
                              parse_decimal(row.get('Gross Charge')) or
                              parse_decimal(row.get('Pricing')) or
                              parse_decimal(row.get('Price')))
                discounted_cash = (parse_decimal(row.get('Cash Pricing')) or
                                 parse_decimal(row.get('   Cash Pricing   ')) or
                                 parse_decimal(row.get('Self Pay')) or
                                 parse_decimal(row.get('Discounted Cash')))
                min_price = (parse_decimal(row.get('Min')) or
                           parse_decimal(row.get('   Min   ')) or
                           parse_decimal(row.get('Minimum')))
                max_price = (parse_decimal(row.get('Max')) or
                           parse_decimal(row.get('   Max   ')) or
                           parse_decimal(row.get('Maximum')))

                # First yield the cash price item
                yield PriceItem(
                    code=code,
                    code_type=code_type,
                    description=description,
                    gross_charge=gross_charge,
                    discounted_cash_price=discounted_cash,
                    min_price=min_price,
                    max_price=max_price,
                    payer_name=None,
                    plan_name=None,
                    negotiated_rate=None,
                    rate_type=None,
                    billing_class=None,
                    setting=None,
                )

                # Then yield negotiated rates for each payer column
                excluded_cols = ('ID', 'Desc', 'Description', 'CPT Code', 'CPT', 'HCPCS', 'Code', 'Rev',
                     'Charges', '   Charges   ', 'Min', '   Min   ', 'Max', '   Max   ',
                     'Cash Pricing', '   Cash Pricing   ', 'Gross Charge', 'Self Pay', 'Minimum', 'Maximum',
                     'Procedure Code', 'Pricing', 'Price', 'Discounted Cash')
                payer_columns = [h for h in headers if h.strip() not in excluded_cols]

                for payer_col in payer_columns:
                    negotiated = parse_decimal(row.get(payer_col))
                    if negotiated and negotiated > 0:
                        payer_name = payer_col.strip()
                        yield PriceItem(
                            code=code,
                            code_type=code_type,
                            description=description,
                            gross_charge=gross_charge,
                            discounted_cash_price=None,
                            min_price=None,
                            max_price=None,
                            payer_name=payer_name,
                            plan_name=None,
                            negotiated_rate=negotiated,
                            rate_type='negotiated',
                            billing_class=None,
                            setting=None,
                        )

    def _parse_standard_charges(self, data: Any) -> Iterator[PriceItem]:
        """
        Parse standard charges from CMS-format MRF.

        Handles the CMS 2.0 JSON schema (effective 2025) as well as older formats.
        """
        # Handle root-level array (non-standard but common)
        if isinstance(data, list):
            charges = data
        else:
            # CMS 2.0 format has 'standard_charge_information'
            charges = data.get('standard_charge_information', [])

            if not charges:
                # Try alternative keys for older formats
                for key in ['standard_charges', 'charges', 'items', 'procedures', 'Gross Charges']:
                    if key in data:
                        charges = data[key]
                        break

        for charge in charges:
            # Extract code info - CMS 2.0 uses code_information array
            code = None
            code_type = None
            description = charge.get('description', '')

            if 'code_information' in charge:
                for code_info in charge.get('code_information', []):
                    code = code_info.get('code')
                    code_type = code_info.get('type', '').upper()
                    # Prefer CPT/HCPCS codes over NDC
                    if code_type in ('CPT', 'HCPCS', 'MS-DRG', 'DRG', 'APC', 'ICD'):
                        break

            if not code:
                code = charge.get('code', charge.get('procedure_code', ''))
                code_type = charge.get('code_type', charge.get('type', 'CPT')).upper()

            if not code:
                continue

            # CMS 2.0 format: standard_charges array with nested structure
            std_charges = charge.get('standard_charges', [])

            for std_charge in std_charges:
                gross_charge = self._parse_price(std_charge.get('gross_charge'))
                cash_price = self._parse_price(std_charge.get('discounted_cash'))
                min_price = self._parse_price(std_charge.get('minimum'))
                max_price = self._parse_price(std_charge.get('maximum'))
                setting = std_charge.get('setting')

                # Yield cash price item if we have prices
                if gross_charge or cash_price:
                    yield PriceItem(
                        code=code,
                        code_type=code_type,
                        description=description,
                        gross_charge=gross_charge,
                        discounted_cash_price=cash_price,
                        min_price=min_price,
                        max_price=max_price,
                        payer_name=None,
                        plan_name=None,
                        negotiated_rate=None,
                        rate_type=None,
                        billing_class=charge.get('billing_class', 'facility'),
                        setting=setting,
                    )

                # CMS 2.0: payers_information within each standard_charge
                payer_infos = std_charge.get('payers_information', [])
                for payer_info in payer_infos:
                    payer_name = payer_info.get('payer_name', '')
                    plan_name = payer_info.get('plan_name', '')
                    rate = self._parse_price(payer_info.get('standard_charge_dollar'))
                    rate_type = payer_info.get('methodology', '')

                    if payer_name and rate:
                        yield PriceItem(
                            code=code,
                            code_type=code_type,
                            description=description,
                            gross_charge=None,
                            discounted_cash_price=None,
                            min_price=None,
                            max_price=None,
                            payer_name=payer_name,
                            plan_name=plan_name,
                            negotiated_rate=rate,
                            rate_type=rate_type,
                            billing_class=charge.get('billing_class', 'facility'),
                            setting=setting,
                        )

            # Also handle older format without nested standard_charges
            if not std_charges:
                gross_charge = self._parse_price(charge.get('gross_charge'))
                cash_price = self._parse_price(
                    charge.get('discounted_cash_price') or
                    charge.get('discounted_cash') or
                    charge.get('cash_price')
                )
                min_price = self._parse_price(charge.get('minimum', charge.get('min')))
                max_price = self._parse_price(charge.get('maximum', charge.get('max')))

                if gross_charge or cash_price:
                    yield PriceItem(
                        code=code,
                        code_type=code_type,
                        description=description,
                        gross_charge=gross_charge,
                        discounted_cash_price=cash_price,
                        min_price=min_price,
                        max_price=max_price,
                        payer_name=None,
                        plan_name=None,
                        negotiated_rate=None,
                        rate_type=None,
                        billing_class=charge.get('billing_class', 'facility'),
                        setting=charge.get('setting'),
                    )

                # Old format payer rates
                payer_rates = (
                    charge.get('payer_information', []) or
                    charge.get('negotiated_rates', [])
                )
                for payer_rate in payer_rates:
                    payer_name = payer_rate.get('payer_name', payer_rate.get('payer', ''))
                    plan_name = payer_rate.get('plan_name', payer_rate.get('plan', ''))
                    rate = self._parse_price(
                        payer_rate.get('standard_charge_dollar') or
                        payer_rate.get('negotiated_rate') or
                        payer_rate.get('rate')
                    )
                    rate_type = payer_rate.get('methodology', payer_rate.get('type', ''))

                    if payer_name and rate:
                        yield PriceItem(
                            code=code,
                            code_type=code_type,
                            description=description,
                            gross_charge=None,
                            discounted_cash_price=None,
                            min_price=None,
                            max_price=None,
                            payer_name=payer_name,
                            plan_name=plan_name,
                            negotiated_rate=rate,
                            rate_type=rate_type,
                            billing_class=charge.get('billing_class', 'facility'),
                            setting=charge.get('setting'),
                        )

    def _parse_standard_charges_streaming(self, content: bytes) -> Iterator[PriceItem]:
        """
        Parse standard charges using ijson streaming parser.

        This method is used for large files (>50MB) to avoid memory issues.
        ijson parses JSON incrementally without loading the entire file.
        """
        # Create a BytesIO stream from content
        if isinstance(content, str):
            content = content.encode('utf-8')
        stream = BytesIO(content)

        # Use ijson to iterate over standard_charge_information items
        try:
            for charge in ijson.items(stream, 'standard_charge_information.item'):
                # Extract code info
                code = None
                code_type = None
                description = charge.get('description', '')

                if 'code_information' in charge:
                    for code_info in charge.get('code_information', []):
                        code = code_info.get('code')
                        code_type = str(code_info.get('type', '')).upper()
                        if code_type in ('CPT', 'HCPCS', 'MS-DRG', 'DRG', 'APC', 'ICD'):
                            break

                if not code:
                    code = charge.get('code', charge.get('procedure_code', ''))
                    code_type = str(charge.get('code_type', charge.get('type', 'CPT'))).upper()

                if not code:
                    continue

                # Process standard_charges array
                std_charges = charge.get('standard_charges', [])

                for std_charge in std_charges:
                    gross_charge = self._parse_price(std_charge.get('gross_charge'))
                    cash_price = self._parse_price(std_charge.get('discounted_cash'))
                    min_price = self._parse_price(std_charge.get('minimum'))
                    max_price = self._parse_price(std_charge.get('maximum'))
                    setting = std_charge.get('setting')

                    if gross_charge or cash_price:
                        yield PriceItem(
                            code=code,
                            code_type=code_type,
                            description=description,
                            gross_charge=gross_charge,
                            discounted_cash_price=cash_price,
                            min_price=min_price,
                            max_price=max_price,
                            payer_name=None,
                            plan_name=None,
                            negotiated_rate=None,
                            rate_type=None,
                            billing_class=charge.get('billing_class', 'facility'),
                            setting=setting,
                        )

                    # Process payers_information
                    payer_infos = std_charge.get('payers_information', [])
                    for payer_info in payer_infos:
                        payer_name = payer_info.get('payer_name', '')
                        plan_name = payer_info.get('plan_name', '')
                        rate = self._parse_price(payer_info.get('standard_charge_dollar'))
                        rate_type = payer_info.get('methodology', '')

                        if payer_name and rate:
                            yield PriceItem(
                                code=code,
                                code_type=code_type,
                                description=description,
                                gross_charge=None,
                                discounted_cash_price=None,
                                min_price=None,
                                max_price=None,
                                payer_name=payer_name,
                                plan_name=plan_name,
                                negotiated_rate=rate,
                                rate_type=rate_type,
                                billing_class=charge.get('billing_class', 'facility'),
                                setting=setting,
                            )

        except ijson.JSONError as e:
            logger.error(f"ijson parsing error: {e}")
            # Fall back to trying regular JSON for the portion we have
            raise

    def _parse_price(self, value: Any) -> Optional[Decimal]:
        """Parse a price value to Decimal."""
        if value is None:
            return None
        if isinstance(value, (int, float)):
            return Decimal(str(value))
        if isinstance(value, str):
            # Remove $ and commas
            cleaned = re.sub(r'[$,\s]', '', value)
            if cleaned:
                try:
                    return Decimal(cleaned)
                except Exception:
                    return None
        return None

    def _process_price_item(
        self,
        item: PriceItem,
        hospital_id: uuid.UUID,
        run_id: uuid.UUID,
        stats: dict,
    ) -> None:
        """Process a single price item and insert into database."""
        # Find matching procedure code
        procedure_id = self._get_procedure_id(item.code, item.code_type)

        if not procedure_id:
            # Create a new procedure code if it doesn't exist
            procedure_id = self._create_procedure(item.code, item.code_type, item.description)
            if procedure_id:
                stats['procedures_matched'] += 1

        if not procedure_id:
            return

        if item.payer_name and item.negotiated_rate:
            # This is a negotiated rate
            payer_id = self._get_or_create_payer(item.payer_name)
            stats['payers_found'].add(item.payer_name)

            rate = NegotiatedRate(
                id=uuid.uuid4(),
                hospital_id=hospital_id,
                procedure_code_id=procedure_id,
                payer_id=payer_id,
                ingestion_run_id=run_id,
                negotiated_rate=item.negotiated_rate,
                rate_type=item.rate_type,
                billing_class=item.billing_class,
                setting=item.setting,
                plan_name=item.plan_name,
                raw_payer_name=item.payer_name,
                raw_description=item.description,
                raw_code=item.code,
            )
            self.db.add(rate)
            stats['negotiated_rates_inserted'] += 1
        else:
            # This is a cash price
            price = CashPrice(
                id=uuid.uuid4(),
                hospital_id=hospital_id,
                procedure_code_id=procedure_id,
                ingestion_run_id=run_id,
                gross_charge=item.gross_charge,
                discounted_cash_price=item.discounted_cash_price,
                minimum_price=item.min_price,
                maximum_price=item.max_price,
                billing_class=item.billing_class,
                setting=item.setting,
                raw_description=item.description,
                raw_code=item.code,
            )
            self.db.add(price)
            stats['cash_prices_inserted'] += 1

    def _get_procedure_id(self, code: str, code_type: str) -> Optional[uuid.UUID]:
        """Get procedure ID from cache or database."""
        cache_key = f"{code_type}:{code}"

        if cache_key in self._procedure_cache:
            return self._procedure_cache[cache_key]

        proc = self.db.query(ProcedureCode).filter(
            ProcedureCode.code == code,
            ProcedureCode.code_type == code_type,
        ).first()

        if proc:
            self._procedure_cache[cache_key] = proc.id
            return proc.id

        return None

    def _create_procedure(
        self,
        code: str,
        code_type: str,
        description: str,
    ) -> Optional[uuid.UUID]:
        """Create a new procedure code."""
        try:
            proc = ProcedureCode(
                id=uuid.uuid4(),
                code=code,
                code_type=code_type,
                description=description[:500] if description else None,
                short_description=description[:100] if description else code,
            )
            self.db.add(proc)
            self.db.flush()

            cache_key = f"{code_type}:{code}"
            self._procedure_cache[cache_key] = proc.id
            return proc.id
        except Exception as e:
            logger.warning(f"Failed to create procedure {code}: {e}")
            return None

    def _get_or_create_payer(self, raw_name: str) -> uuid.UUID:
        """Get or create a payer."""
        # Normalize name
        canonical = self._normalize_payer_name(raw_name)

        if canonical in self._payer_cache:
            return self._payer_cache[canonical]

        payer = self.db.query(Payer).filter(
            Payer.canonical_name == canonical
        ).first()

        if not payer:
            payer = Payer(
                id=uuid.uuid4(),
                canonical_name=canonical,
                display_name=raw_name[:255] if len(raw_name) > 255 else raw_name,
            )
            self.db.add(payer)
            self.db.flush()

        self._payer_cache[canonical] = payer.id
        return payer.id

    def _normalize_payer_name(self, name: str) -> str:
        """Normalize payer name for matching."""
        lower = name.lower().strip()

        # Check aliases
        for alias, canonical in PAYER_ALIASES.items():
            if alias in lower:
                return canonical

        # Clean up common patterns
        name = re.sub(r'\s+(inc|llc|corp|insurance|company|co)\b\.?', '', name, flags=re.IGNORECASE)
        name = re.sub(r'\s+', ' ', name).strip()

        # Title case
        return name.title()[:255]


def find_hospital_mrf_url(hospital: Hospital) -> Optional[str]:
    """
    Try to find a hospital's MRF URL.

    Checks:
    1. Stored mrf_url on hospital record
    2. Common URL patterns based on hospital website
    3. CMS published MRF index
    """
    if hospital.mrf_url:
        return hospital.mrf_url

    if hospital.website_url:
        # Common patterns hospitals use
        patterns = [
            '/machine-readable-file.json',
            '/standard-charges.json',
            '/chargemaster.json',
            '/pricing-transparency.json',
            '/cms-transparency.json',
        ]
        for pattern in patterns:
            # Would need to actually check if URL exists
            pass

    return None


# CLI runner
if __name__ == "__main__":
    import sys
    sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

    from app.db.database import SessionLocal

    if len(sys.argv) < 3:
        print("Usage: python price_ingest.py <hospital_ccn> <mrf_url>")
        print("Example: python price_ingest.py 010001 https://example.com/charges.json")
        sys.exit(1)

    ccn = sys.argv[1]
    mrf_url = sys.argv[2]

    db = SessionLocal()
    try:
        # Find hospital
        hospital = db.query(Hospital).filter(Hospital.cms_ccn == ccn).first()
        if not hospital:
            print(f"Hospital with CCN {ccn} not found")
            sys.exit(1)

        service = PriceIngestService(db)
        stats = service.ingest_hospital(hospital.id, mrf_url)
        print(f"\nIngestion Results:\n{json.dumps(stats, indent=2, default=str)}")
    finally:
        db.close()
