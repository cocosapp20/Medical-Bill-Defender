#!/usr/bin/env python3
"""
CLI script to run MRF ingestion for a hospital.

Usage:
    python scripts/run_ingestion.py --url <MRF_URL> --hospital-id <ID> --hospital-name <NAME>

Example with real hospital MRF:
    python scripts/run_ingestion.py \
        --url "https://www.communityhealthnetwork.com/getmedia/[file-id]/standard-charges.json" \
        --hospital-id "community-health-indianapolis" \
        --hospital-name "Community Health Network"

Note: Many hospital MRFs are large (100MB+). For testing, we use smaller examples.
"""

import argparse
import json
import sys
from pathlib import Path

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.ingestion.runner import run_ingestion


# Sample hospital MRF URLs for testing
# These are publicly available price transparency files
SAMPLE_HOSPITALS = [
    {
        "id": "rush-chicago",
        "name": "Rush University Medical Center",
        "url": "https://www.rush.edu/sites/default/files/media-documents/395986717_rush-university-medical-center_standardcharges.csv",
    },
    {
        "id": "northwestern-chicago",
        "name": "Northwestern Memorial Hospital",
        "url": "https://www.nm.org/cdn/files/nmdp/northwestern-memorial-hospital-standard-charges.csv",
    },
    {
        "id": "ucla-health",
        "name": "UCLA Health",
        "url": "https://www.uclahealth.org/sites/default/files/documents/reagan-medical-center-standard-charges.csv",
    },
]


def main():
    parser = argparse.ArgumentParser(
        description="Run MRF ingestion for a hospital",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Run with a specific URL
  python scripts/run_ingestion.py --url https://example.com/charges.json --hospital-id test-hospital

  # Run with a sample hospital
  python scripts/run_ingestion.py --sample rush-chicago

  # List available samples
  python scripts/run_ingestion.py --list-samples
        """,
    )

    parser.add_argument(
        "--url",
        help="URL of the MRF file to download and parse",
    )
    parser.add_argument(
        "--hospital-id",
        help="Unique identifier for the hospital",
    )
    parser.add_argument(
        "--hospital-name",
        default="Unknown Hospital",
        help="Hospital name for logging",
    )
    parser.add_argument(
        "--sample",
        help="Use a pre-configured sample hospital",
        choices=[h["id"] for h in SAMPLE_HOSPITALS],
    )
    parser.add_argument(
        "--list-samples",
        action="store_true",
        help="List available sample hospitals",
    )
    parser.add_argument(
        "--data-dir",
        default="./data",
        help="Directory for downloaded files (default: ./data)",
    )
    parser.add_argument(
        "--store-db",
        action="store_true",
        help="Store results to database (requires running Postgres)",
    )
    parser.add_argument(
        "--output",
        help="Write results to JSON file",
    )

    args = parser.parse_args()

    # List samples
    if args.list_samples:
        print("\nAvailable sample hospitals:\n")
        for h in SAMPLE_HOSPITALS:
            print(f"  {h['id']}")
            print(f"    Name: {h['name']}")
            print(f"    URL:  {h['url'][:80]}...")
            print()
        return

    # Get hospital info
    if args.sample:
        hospital = next(h for h in SAMPLE_HOSPITALS if h["id"] == args.sample)
        url = hospital["url"]
        hospital_id = hospital["id"]
        hospital_name = hospital["name"]
    elif args.url:
        url = args.url
        hospital_id = args.hospital_id or "test-hospital"
        hospital_name = args.hospital_name
    else:
        parser.error("Either --url or --sample is required")
        return

    print(f"\n{'='*60}")
    print(f"Medical Bill Defender - MRF Ingestion")
    print(f"{'='*60}")
    print(f"Hospital: {hospital_name}")
    print(f"ID:       {hospital_id}")
    print(f"URL:      {url[:80]}{'...' if len(url) > 80 else ''}")
    print(f"{'='*60}\n")

    # Run ingestion
    result = run_ingestion(
        hospital_id=hospital_id,
        mrf_url=url,
        hospital_name=hospital_name,
        data_dir=args.data_dir,
        store_to_db=args.store_db,
    )

    # Print results
    print(f"\n{'='*60}")
    print("INGESTION RESULTS")
    print(f"{'='*60}")

    if result["success"]:
        print(f"Status:       SUCCESS")
        print(f"Run ID:       {result['run_id']}")
        print(f"Duration:     {result['duration_seconds']:.2f} seconds")
        print(f"Adapter:      {result['adapter_used']}")
        print(f"\nFile Info:")
        print(f"  Path:       {result['file_path']}")
        print(f"  Size:       {result['file_size']:,} bytes")
        print(f"  Hash:       {result['file_hash'][:16]}...")
        print(f"\nStatistics:")
        stats = result["stats"]
        print(f"  Records processed:    {stats['records_processed']:,}")
        print(f"  Cash prices found:    {stats['cash_prices_found']:,}")
        print(f"  Negotiated rates:     {stats['negotiated_rates_found']:,}")
        print(f"  Unique procedures:    {stats['unique_procedures']:,}")
        print(f"  Unique payers:        {stats['unique_payers']:,}")
    else:
        print(f"Status:       FAILED")
        print(f"Error:        {result.get('error', 'Unknown error')}")

    print(f"{'='*60}\n")

    # Write to file if requested
    if args.output:
        with open(args.output, "w") as f:
            json.dump(result, f, indent=2, default=str)
        print(f"Results written to: {args.output}\n")

    return 0 if result["success"] else 1


if __name__ == "__main__":
    sys.exit(main())
