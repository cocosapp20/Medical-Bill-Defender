"""
Streaming parser for large hospital price files (50GB+).

CRITICAL: The standard json.load() will crash on files > RAM size.
This module uses ijson for streaming parsing - never loads entire file.

Usage:
    python -m app.ingestion.chunked_parser /path/to/50gb_file.json

Features:
    - Memory-efficient streaming (constant ~100MB RAM regardless of file size)
    - Checkpoint/resume capability (if crash at 90%, resume from there)
    - Progress tracking with ETA
    - Batch database inserts (100x faster than individual)
    - Gzip support for compressed files
"""

import os
import sys
import gzip
import time
from pathlib import Path
from typing import Iterator, Generator, Optional
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from decimal import Decimal
import structlog

# ijson must be installed: pip install ijson
try:
    import ijson
except ImportError:
    print("ERROR: ijson is required for streaming parsing.")
    print("Install with: pip install ijson")
    sys.exit(1)

logger = structlog.get_logger()


@dataclass
class ChunkStats:
    """Statistics for parsing progress."""
    total_records: int = 0
    processed_records: int = 0
    failed_records: int = 0
    chunk_number: int = 0
    start_time: float = field(default_factory=time.time)
    bytes_read: int = 0
    file_size: int = 0

    @property
    def elapsed_seconds(self) -> float:
        return time.time() - self.start_time

    @property
    def records_per_second(self) -> float:
        if self.elapsed_seconds > 0:
            return self.processed_records / self.elapsed_seconds
        return 0

    @property
    def progress_percent(self) -> float:
        if self.file_size > 0:
            return (self.bytes_read / self.file_size) * 100
        return 0

    @property
    def eta_seconds(self) -> Optional[float]:
        if self.bytes_read > 0 and self.elapsed_seconds > 0:
            bytes_per_second = self.bytes_read / self.elapsed_seconds
            remaining_bytes = self.file_size - self.bytes_read
            if bytes_per_second > 0:
                return remaining_bytes / bytes_per_second
        return None

    def format_eta(self) -> str:
        eta = self.eta_seconds
        if eta is None:
            return "calculating..."
        return str(timedelta(seconds=int(eta)))


class StreamingMRFParser:
    """
    Memory-efficient parser for 50GB+ hospital MRF files.

    Uses ijson for streaming JSON parsing - never loads entire file into memory.
    Processes in configurable chunk sizes with checkpoint/resume capability.

    Example:
        parser = StreamingMRFParser("/data/hospital_prices.json")
        for chunk in parser.parse_streaming():
            # Process batch of 10,000 records
            db.bulk_insert(chunk)
    """

    DEFAULT_CHUNK_SIZE = 10_000  # Records per batch

    def __init__(
        self,
        file_path: str,
        chunk_size: int = DEFAULT_CHUNK_SIZE,
        checkpoint_file: str = None,
        json_path: str = "standard_charge_information.item"
    ):
        """
        Initialize streaming parser.

        Args:
            file_path: Path to the JSON file (can be .gz compressed)
            chunk_size: Number of records per yielded batch
            checkpoint_file: Path to checkpoint file for resume (auto-generated if None)
            json_path: JSONPath to the array items (ijson format)
        """
        self.file_path = Path(file_path)
        self.chunk_size = chunk_size
        self.checkpoint_file = checkpoint_file or f"{file_path}.checkpoint"
        self.json_path = json_path
        self.stats = ChunkStats()

        if not self.file_path.exists():
            raise FileNotFoundError(f"File not found: {file_path}")

        # Get file size for progress tracking
        self.stats.file_size = self.file_path.stat().st_size

    def _open_file(self):
        """Open file with optional gzip decompression."""
        if str(self.file_path).endswith('.gz'):
            return gzip.open(self.file_path, 'rb')
        return open(self.file_path, 'rb')

    def _load_checkpoint(self) -> int:
        """Load last processed position for resume."""
        try:
            with open(self.checkpoint_file, 'r') as f:
                position = int(f.read().strip())
                logger.info("Resuming from checkpoint", position=position)
                return position
        except FileNotFoundError:
            return 0
        except ValueError:
            logger.warning("Invalid checkpoint file, starting from beginning")
            return 0

    def _save_checkpoint(self, position: int) -> None:
        """Save checkpoint for resume capability."""
        with open(self.checkpoint_file, 'w') as f:
            f.write(str(position))

    def _validate_item(self, item: dict) -> bool:
        """
        Basic validation that item has required fields.

        Override this for custom validation logic.
        """
        # Must have either description or code
        if not item.get('description') and not item.get('code'):
            return False

        # Must have some pricing information
        has_charges = bool(item.get('standard_charges'))
        has_price = any([
            item.get('gross_charge'),
            item.get('discounted_cash_price'),
            item.get('cash_price'),
        ])

        return has_charges or has_price

    def _log_progress(self) -> None:
        """Log parsing progress."""
        logger.info(
            "Parsing progress",
            chunk=self.stats.chunk_number,
            processed=self.stats.processed_records,
            failed=self.stats.failed_records,
            progress_pct=f"{self.stats.progress_percent:.1f}%",
            rate=f"{self.stats.records_per_second:.0f} rec/s",
            eta=self.stats.format_eta()
        )

    def parse_streaming(self) -> Generator[list[dict], None, ChunkStats]:
        """
        Parse large JSON file as a stream, yielding chunks.

        This generator yields lists of CHUNK_SIZE records at a time.
        Memory usage stays constant regardless of file size.

        Yields:
            Lists of parsed records (each list has up to CHUNK_SIZE items)

        Returns:
            Final ChunkStats after all processing complete

        Example:
            parser = StreamingMRFParser("50gb_file.json")
            for chunk in parser.parse_streaming():
                # chunk is a list of ~10,000 records
                await batch_insert_to_database(chunk)
        """
        start_position = self._load_checkpoint()
        current_position = 0
        current_chunk = []

        logger.info(
            "Starting streaming parse",
            file=str(self.file_path),
            file_size_gb=f"{self.stats.file_size / (1024**3):.2f}",
            resume_from=start_position,
            chunk_size=self.chunk_size,
            json_path=self.json_path
        )

        try:
            with self._open_file() as f:
                # Create tracking wrapper to measure bytes read
                tracked_file = _ByteCountingWrapper(f, self.stats)

                # Use ijson for streaming JSON parsing
                # This parses array items one by one, never loading full file
                parser = ijson.items(tracked_file, self.json_path)

                for item in parser:
                    current_position += 1
                    self.stats.total_records += 1

                    # Skip already processed records (resume from checkpoint)
                    if current_position <= start_position:
                        if current_position % 100000 == 0:
                            logger.debug(
                                "Skipping to checkpoint",
                                current=current_position,
                                target=start_position
                            )
                        continue

                    try:
                        # Validate and add to chunk
                        if self._validate_item(item):
                            current_chunk.append(item)
                            self.stats.processed_records += 1
                        else:
                            self.stats.failed_records += 1
                    except Exception as e:
                        logger.warning("Item parse error", error=str(e), position=current_position)
                        self.stats.failed_records += 1

                    # Yield chunk when full
                    if len(current_chunk) >= self.chunk_size:
                        self.stats.chunk_number += 1
                        yield current_chunk

                        # Save checkpoint after successful chunk yield
                        self._save_checkpoint(current_position)
                        self._log_progress()

                        current_chunk = []

                # Yield final partial chunk
                if current_chunk:
                    self.stats.chunk_number += 1
                    yield current_chunk
                    self._save_checkpoint(current_position)

        except ijson.JSONError as e:
            logger.error(
                "JSON parsing error",
                error=str(e),
                position=current_position,
                bytes_read=self.stats.bytes_read
            )
            raise
        except Exception as e:
            logger.error(
                "Streaming parse failed",
                error=str(e),
                position=current_position,
                stats={
                    'processed': self.stats.processed_records,
                    'failed': self.stats.failed_records
                }
            )
            raise

        # Clean up checkpoint on successful completion
        try:
            Path(self.checkpoint_file).unlink()
        except FileNotFoundError:
            pass

        logger.info(
            "Streaming parse complete",
            total=self.stats.total_records,
            processed=self.stats.processed_records,
            failed=self.stats.failed_records,
            chunks=self.stats.chunk_number,
            duration=f"{self.stats.elapsed_seconds:.1f}s",
            rate=f"{self.stats.records_per_second:.0f} rec/s"
        )

        return self.stats


class _ByteCountingWrapper:
    """Wrapper to track bytes read for progress reporting."""

    def __init__(self, file_obj, stats: ChunkStats):
        self._file = file_obj
        self._stats = stats

    def read(self, size=-1):
        data = self._file.read(size)
        self._stats.bytes_read += len(data) if data else 0
        return data


# ============================================================================
# Database Batch Insert Functions
# ============================================================================

async def ingest_large_file_to_db(
    file_path: str,
    db_session,
    hospital_id: str
) -> ChunkStats:
    """
    Ingest a 50GB+ MRF file into database with memory-efficient processing.

    Args:
        file_path: Path to the JSON file
        db_session: SQLAlchemy async session
        hospital_id: UUID of the hospital

    Returns:
        ChunkStats with ingestion statistics
    """
    from sqlalchemy.dialects.postgresql import insert
    from sqlalchemy import func
    from app.db.models import NegotiatedRate, CashPrice

    parser = StreamingMRFParser(file_path)
    records_inserted = 0

    for chunk in parser.parse_streaming():
        # Transform chunk to database records
        cash_records = []
        rate_records = []

        for item in chunk:
            transformed = _transform_item_to_db_records(item, hospital_id)
            cash_records.extend(transformed.get('cash_prices', []))
            rate_records.extend(transformed.get('negotiated_rates', []))

        # Batch insert cash prices with upsert
        if cash_records:
            stmt = insert(CashPrice).values(cash_records)
            stmt = stmt.on_conflict_do_update(
                index_elements=['hospital_id', 'procedure_code_id'],
                set_={
                    'gross_charge': stmt.excluded.gross_charge,
                    'discounted_cash': stmt.excluded.discounted_cash,
                    'minimum': stmt.excluded.minimum,
                    'maximum': stmt.excluded.maximum,
                    'updated_at': func.now()
                }
            )
            await db_session.execute(stmt)

        # Batch insert negotiated rates with upsert
        if rate_records:
            stmt = insert(NegotiatedRate).values(rate_records)
            stmt = stmt.on_conflict_do_update(
                index_elements=['hospital_id', 'procedure_code_id', 'payer_id', 'plan_name'],
                set_={
                    'rate': stmt.excluded.rate,
                    'rate_type': stmt.excluded.rate_type,
                    'updated_at': func.now()
                }
            )
            await db_session.execute(stmt)

        await db_session.commit()
        records_inserted += len(cash_records) + len(rate_records)

        logger.info(
            "Chunk inserted",
            chunk=parser.stats.chunk_number,
            records_in_chunk=len(cash_records) + len(rate_records),
            total_inserted=records_inserted
        )

    return parser.stats


def _transform_item_to_db_records(item: dict, hospital_id: str) -> dict:
    """Transform a single MRF item to database records."""
    from uuid import uuid4

    cash_prices = []
    negotiated_rates = []

    code_info = item.get('code_information', [])
    if not code_info and item.get('code'):
        code_info = [{'code': item['code'], 'type': item.get('code_type', 'CPT')}]

    for code_entry in code_info:
        procedure_code = code_entry.get('code')
        if not procedure_code:
            continue

        charges = item.get('standard_charges', [item])

        for charge in charges:
            # Extract cash prices
            gross = _parse_decimal(charge.get('gross_charge'))
            discounted = _parse_decimal(
                charge.get('discounted_cash_price') or charge.get('cash_price')
            )
            minimum = _parse_decimal(charge.get('minimum') or charge.get('min'))
            maximum = _parse_decimal(charge.get('maximum') or charge.get('max'))

            if gross or discounted:
                cash_prices.append({
                    'id': str(uuid4()),
                    'hospital_id': hospital_id,
                    'procedure_code': procedure_code,
                    'gross_charge': gross,
                    'discounted_cash': discounted,
                    'minimum': minimum,
                    'maximum': maximum,
                    'billing_class': charge.get('billing_class', 'facility'),
                    'setting': charge.get('setting', ''),
                })

            # Extract payer rates
            for payer in charge.get('payers_information', []):
                rate = _parse_decimal(
                    payer.get('standard_charge_dollar') or
                    payer.get('negotiated_rate') or
                    payer.get('rate')
                )
                if rate:
                    negotiated_rates.append({
                        'id': str(uuid4()),
                        'hospital_id': hospital_id,
                        'procedure_code': procedure_code,
                        'payer_name': payer.get('payer_name', ''),
                        'plan_name': payer.get('plan_name', ''),
                        'rate': rate,
                        'rate_type': payer.get('standard_charge_methodology', 'negotiated'),
                        'billing_class': charge.get('billing_class', 'facility'),
                    })

    return {
        'cash_prices': cash_prices,
        'negotiated_rates': negotiated_rates
    }


def _parse_decimal(value) -> Optional[Decimal]:
    """Safely parse a value to Decimal."""
    if value is None:
        return None
    try:
        if isinstance(value, str):
            value = value.replace('$', '').replace(',', '').strip()
        return Decimal(str(value))
    except (ValueError, TypeError, ArithmeticError):
        return None


# ============================================================================
# CLI Interface
# ============================================================================

def main():
    """Command-line interface for parsing large files."""
    import argparse

    parser = argparse.ArgumentParser(
        description="Parse large hospital price transparency files (50GB+)"
    )
    parser.add_argument("file", help="Path to the JSON file to parse")
    parser.add_argument(
        "--chunk-size",
        type=int,
        default=10000,
        help="Number of records per batch (default: 10000)"
    )
    parser.add_argument(
        "--json-path",
        default="standard_charge_information.item",
        help="JSONPath to the array items (default: standard_charge_information.item)"
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Parse without database insertion"
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Resume from checkpoint if available"
    )

    args = parser.parse_args()

    # Delete checkpoint if not resuming
    checkpoint_file = f"{args.file}.checkpoint"
    if not args.resume and Path(checkpoint_file).exists():
        Path(checkpoint_file).unlink()
        print(f"Deleted checkpoint file: {checkpoint_file}")

    print(f"\n{'='*60}")
    print(f"STREAMING PARSER FOR LARGE FILES")
    print(f"{'='*60}")
    print(f"File: {args.file}")
    print(f"Chunk size: {args.chunk_size:,} records")
    print(f"JSON path: {args.json_path}")
    print(f"Dry run: {args.dry_run}")
    print(f"{'='*60}\n")

    mrf_parser = StreamingMRFParser(
        args.file,
        chunk_size=args.chunk_size,
        json_path=args.json_path
    )

    chunk_count = 0
    record_count = 0

    for chunk in mrf_parser.parse_streaming():
        chunk_count += 1
        record_count += len(chunk)

        if args.dry_run:
            print(f"Chunk {chunk_count}: {len(chunk)} records (total: {record_count:,})")
            # Show sample from first chunk
            if chunk_count == 1 and chunk:
                print(f"Sample record: {chunk[0].get('description', 'N/A')[:50]}...")
        else:
            # Here you would insert to database
            print(f"Chunk {chunk_count}: Would insert {len(chunk)} records")

    print(f"\n{'='*60}")
    print(f"COMPLETE")
    print(f"{'='*60}")
    print(f"Total chunks: {chunk_count}")
    print(f"Total records: {record_count:,}")
    print(f"Duration: {mrf_parser.stats.elapsed_seconds:.1f}s")
    print(f"Rate: {mrf_parser.stats.records_per_second:.0f} records/second")
    print(f"{'='*60}\n")


if __name__ == "__main__":
    main()
