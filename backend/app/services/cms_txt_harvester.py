"""
CMS TXT File Harvester

Fetches fresh MRF URLs from hospital cms-hpt.txt files.
CMS requires hospitals to publish this file at their website root.

Reference: https://www.cms.gov/hospital-price-transparency
"""

import csv
import json
import logging
import re
import time
from dataclasses import dataclass
from typing import Optional, Iterator
from urllib.parse import urlparse, urljoin
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
from sqlalchemy.orm import Session

from app.db.models import Hospital

logger = logging.getLogger(__name__)


@dataclass
class CMSTxtEntry:
    """Parsed entry from cms-hpt.txt file."""
    hospital_location_name: str
    source_page_url: str
    mrf_url: str
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None


@dataclass
class HarvestResult:
    """Result of harvesting from one hospital."""
    hospital_id: str
    hospital_name: str
    domain: str
    success: bool
    mrf_urls: list[str]
    error: Optional[str] = None


class CMSTxtHarvester:
    """Harvest MRF URLs from hospital cms-hpt.txt files."""

    TIMEOUT = 15
    USER_AGENT = "MedicalBillDefender/1.0 (Price Transparency Research)"

    def __init__(self, db: Session):
        self.db = db
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': self.USER_AGENT,
            'Accept': 'text/plain, application/json, */*',
        })

    def harvest_all(
        self,
        limit: Optional[int] = None,
        parallel: int = 10,
    ) -> dict:
        """
        Harvest MRF URLs from all hospitals with website URLs.

        Args:
            limit: Max hospitals to process
            parallel: Number of parallel requests

        Returns:
            Summary statistics
        """
        # Get hospitals with website URLs
        hospitals = self._get_hospitals_with_websites(limit)

        logger.info(f"Harvesting cms-hpt.txt from {len(hospitals)} hospitals...")

        stats = {
            'total': len(hospitals),
            'success': 0,
            'failed': 0,
            'urls_found': 0,
            'urls_updated': 0,
            'errors': [],
        }

        # Process in parallel
        with ThreadPoolExecutor(max_workers=parallel) as executor:
            futures = {
                executor.submit(self._harvest_hospital, h): h
                for h in hospitals
            }

            for i, future in enumerate(as_completed(futures)):
                hospital = futures[future]
                try:
                    result = future.result()

                    if result.success and result.mrf_urls:
                        stats['success'] += 1
                        stats['urls_found'] += len(result.mrf_urls)

                        # Update hospital MRF URL in database
                        best_url = self._select_best_url(result.mrf_urls)
                        if best_url and best_url != hospital.mrf_url:
                            hospital.mrf_url = best_url
                            stats['urls_updated'] += 1

                        logger.info(f"[{i+1}/{len(hospitals)}] {result.hospital_name}: {len(result.mrf_urls)} URLs")
                    else:
                        stats['failed'] += 1
                        if result.error:
                            stats['errors'].append(f"{result.hospital_name}: {result.error}")

                except Exception as e:
                    stats['failed'] += 1
                    stats['errors'].append(f"{hospital.name}: {str(e)[:50]}")

        self.db.commit()
        stats['errors'] = stats['errors'][:20]  # Keep first 20 errors

        logger.info(f"Harvest complete: {stats['success']} succeeded, {stats['urls_updated']} URLs updated")
        return stats

    def _get_hospitals_with_websites(self, limit: Optional[int] = None) -> list[Hospital]:
        """Get hospitals that have website URLs."""
        query = self.db.query(Hospital).filter(
            Hospital.website_url.isnot(None),
            Hospital.website_url != '',
        )

        if limit:
            query = query.limit(limit)

        return query.all()

    def _harvest_hospital(self, hospital: Hospital) -> HarvestResult:
        """Harvest MRF URLs from a single hospital's cms-hpt.txt."""
        domain = self._extract_domain(hospital.website_url)

        if not domain:
            return HarvestResult(
                hospital_id=str(hospital.id),
                hospital_name=hospital.name,
                domain='',
                success=False,
                mrf_urls=[],
                error="Invalid website URL"
            )

        # Try multiple possible locations
        txt_urls = [
            f"https://{domain}/cms-hpt.txt",
            f"https://www.{domain}/cms-hpt.txt",
            f"https://{domain}/.well-known/cms-hpt.txt",
        ]

        for txt_url in txt_urls:
            try:
                response = self.session.get(txt_url, timeout=self.TIMEOUT, allow_redirects=True)

                if response.status_code == 200:
                    mrf_urls = self._parse_cms_txt(response.text)

                    if mrf_urls:
                        return HarvestResult(
                            hospital_id=str(hospital.id),
                            hospital_name=hospital.name,
                            domain=domain,
                            success=True,
                            mrf_urls=mrf_urls,
                        )

            except requests.RequestException:
                continue

        return HarvestResult(
            hospital_id=str(hospital.id),
            hospital_name=hospital.name,
            domain=domain,
            success=False,
            mrf_urls=[],
            error="cms-hpt.txt not found"
        )

    def _extract_domain(self, url: str) -> Optional[str]:
        """Extract domain from URL."""
        if not url:
            return None

        # Add scheme if missing
        if not url.startswith('http'):
            url = 'https://' + url

        try:
            parsed = urlparse(url)
            domain = parsed.netloc or parsed.path.split('/')[0]
            # Remove www. prefix for consistency
            domain = re.sub(r'^www\.', '', domain)
            return domain.lower()
        except Exception:
            return None

    def _parse_cms_txt(self, content: str) -> list[str]:
        """
        Parse cms-hpt.txt content to extract MRF URLs.

        The CMS format is CSV with columns:
        - hospital-location-name
        - source-page-url
        - standard-charge-file-url (the MRF URL)
        - hospital-contact-email
        - hospital-contact-phone
        """
        mrf_urls = []

        try:
            # Try parsing as CSV
            lines = content.strip().split('\n')

            # Skip header if present
            start_idx = 0
            if lines and any(h in lines[0].lower() for h in ['hospital', 'location', 'url', 'charge']):
                start_idx = 1

            for line in lines[start_idx:]:
                if not line.strip():
                    continue

                # Parse CSV line
                parts = self._parse_csv_line(line)

                # MRF URL is typically in the 3rd column (standard-charge-file-url)
                if len(parts) >= 3:
                    mrf_url = parts[2].strip()
                    if mrf_url and self._is_valid_mrf_url(mrf_url):
                        mrf_urls.append(mrf_url)

        except Exception as e:
            logger.debug(f"Error parsing cms-hpt.txt: {e}")

        return mrf_urls

    def _parse_csv_line(self, line: str) -> list[str]:
        """Parse a single CSV line, handling quoted fields."""
        result = []
        current = []
        in_quotes = False

        for char in line:
            if char == '"':
                in_quotes = not in_quotes
            elif char == ',' and not in_quotes:
                result.append(''.join(current))
                current = []
            else:
                current.append(char)

        result.append(''.join(current))
        return result

    def _is_valid_mrf_url(self, url: str) -> bool:
        """Check if URL looks like a valid MRF file URL."""
        if not url.startswith('http'):
            return False

        # Check for common MRF file extensions
        lower_url = url.lower()
        valid_extensions = ['.json', '.csv', '.xlsx', '.zip', '.xml']

        return any(ext in lower_url for ext in valid_extensions)

    def _select_best_url(self, urls: list[str]) -> Optional[str]:
        """Select the best MRF URL (prefer JSON format)."""
        if not urls:
            return None

        # Prefer JSON files
        for url in urls:
            if '.json' in url.lower():
                return url

        # Then CSV
        for url in urls:
            if '.csv' in url.lower():
                return url

        # Otherwise, return first URL
        return urls[0]


def test_hospital_txt(domain: str) -> dict:
    """Test fetching cms-hpt.txt from a hospital domain."""
    session = requests.Session()
    session.headers.update({'User-Agent': 'MedicalBillDefender/1.0'})

    txt_url = f"https://{domain}/cms-hpt.txt"

    try:
        resp = session.get(txt_url, timeout=15, allow_redirects=True)
        return {
            'url': txt_url,
            'status': resp.status_code,
            'content': resp.text[:1000] if resp.status_code == 200 else None,
        }
    except Exception as e:
        return {
            'url': txt_url,
            'status': 'error',
            'error': str(e),
        }


# CLI runner
if __name__ == "__main__":
    import sys
    sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

    if len(sys.argv) > 1:
        # Test a specific domain
        domain = sys.argv[1]
        result = test_hospital_txt(domain)
        print(f"\nTesting {domain}:")
        print(f"  Status: {result['status']}")
        if result.get('content'):
            print(f"  Content preview:\n{result['content'][:500]}")
        if result.get('error'):
            print(f"  Error: {result['error']}")
    else:
        from app.db.database import SessionLocal

        db = SessionLocal()
        try:
            harvester = CMSTxtHarvester(db)
            stats = harvester.harvest_all(limit=50)

            print("\n=== CMS TXT Harvest Results ===")
            for key, value in stats.items():
                if key != 'errors':
                    print(f"  {key}: {value}")
        finally:
            db.close()
