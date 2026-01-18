"""
Bulk MRF URL Discovery

Discovers fresh MRF URLs by:
1. Constructing likely domain names from hospital names
2. Checking for cms-hpt.txt files at those domains
3. Parsing MRF URLs from found txt files
"""

import re
import logging
import requests
from dataclasses import dataclass
from typing import Optional
from concurrent.futures import ThreadPoolExecutor, as_completed

from sqlalchemy.orm import Session

from app.db.models import Hospital

logger = logging.getLogger(__name__)


@dataclass
class DiscoveryResult:
    """Result of MRF discovery for one hospital."""
    hospital_id: str
    hospital_name: str
    ccn: str
    domain_found: Optional[str]
    mrf_urls: list[str]
    success: bool


class BulkMRFDiscovery:
    """Discover MRF URLs by checking common domain patterns."""

    # Known hospital system domains (name patterns -> domain)
    KNOWN_DOMAINS = {
        'mayo': 'mayoclinic.org',
        'cleveland clinic': 'clevelandclinic.org',
        'hopkins': 'hopkinsmedicine.org',
        'ucla': 'uclahealth.org',
        'mount sinai': 'mountsinai.org',
        'nyu': 'nyulangone.org',
        'penn': 'pennmedicine.org',
        'mass general': 'massgeneral.org',
        'stanford': 'stanfordhealthcare.org',
        'cedars': 'cedars-sinai.org',
        'kaiser': 'kaiserpermanente.org',
        'ascension': 'ascension.org',
        'hca': 'hcahealthcare.com',
        'tenet': 'tenethealth.com',
        'community health': 'chs.net',
        'universal health': 'uhsinc.com',
        'trinity': 'trinity-health.org',
        'commonspirit': 'commonspirit.org',
        'dignity': 'dignityhealth.org',
        'providence': 'providence.org',
        'adventhealth': 'adventhealth.com',
        'advocate': 'advocatehealth.com',
        'atrium': 'atriumhealth.org',
        'banner': 'bannerhealth.com',
        'baylor': 'bswhealth.com',
        'beaumont': 'beaumont.org',
        'bon secours': 'bonsecours.com',
        'carilion': 'carilionclinic.org',
        'christus': 'christushealth.org',
        'cone health': 'conehealth.com',
        'duke': 'dukehealth.org',
        'emory': 'emoryhealthcare.org',
        'geisinger': 'geisinger.org',
        'hackensack': 'hackensackmeridianhealth.org',
        'hartford': 'hhchealth.org',
        'henry ford': 'henryford.com',
        'houston methodist': 'houstonmethodist.org',
        'inova': 'inova.org',
        'intermountain': 'intermountainhealthcare.org',
        'jefferson': 'jeffersonhealth.org',
        'lehigh': 'lvhn.org',
        'memorial hermann': 'memorialhermann.org',
        'memorial sloan': 'mskcc.org',
        'mercy': 'mercy.net',
        'methodist': 'methodisthealthsystem.org',
        'northshore': 'northshore.org',
        'northwestern': 'nm.org',
        'novant': 'novanthealth.org',
        'ochsner': 'ochsner.org',
        'orlando health': 'orlandohealth.com',
        'parkland': 'parklandhospital.com',
        'piedmont': 'piedmont.org',
        'rush': 'rush.edu',
        'scripps': 'scripps.org',
        'sharp': 'sharp.com',
        'spectrum': 'spectrumhealth.org',
        'sutter': 'sutterhealth.org',
        'ucsf': 'ucsfhealth.org',
        'vanderbilt': 'vumc.org',
        'wellstar': 'wellstar.org',
    }

    TIMEOUT = 10
    USER_AGENT = "MedicalBillDefender/1.0 (Price Transparency Research)"

    def __init__(self, db: Session):
        self.db = db
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': self.USER_AGENT,
            'Accept': 'text/plain, */*',
        })

    def discover_all(
        self,
        limit: Optional[int] = None,
        parallel: int = 20,
        update_db: bool = True,
    ) -> dict:
        """
        Discover MRF URLs for all hospitals.

        Args:
            limit: Max hospitals to process
            parallel: Number of parallel requests
            update_db: Whether to update database with found URLs

        Returns:
            Summary statistics
        """
        # Get hospitals without working MRF URLs
        hospitals = self._get_hospitals_to_check(limit)

        logger.info(f"Discovering MRF URLs for {len(hospitals)} hospitals...")

        stats = {
            'total': len(hospitals),
            'discovered': 0,
            'failed': 0,
            'urls_found': 0,
            'urls_updated': 0,
        }

        results = []

        with ThreadPoolExecutor(max_workers=parallel) as executor:
            futures = {
                executor.submit(self._discover_hospital, h): h
                for h in hospitals
            }

            for i, future in enumerate(as_completed(futures)):
                hospital = futures[future]
                try:
                    result = future.result()
                    results.append(result)

                    if result.success and result.mrf_urls:
                        stats['discovered'] += 1
                        stats['urls_found'] += len(result.mrf_urls)

                        if update_db:
                            best_url = self._select_best_url(result.mrf_urls)
                            if best_url:
                                hospital.mrf_url = best_url
                                stats['urls_updated'] += 1

                        if (i + 1) % 50 == 0:
                            logger.info(f"Progress: {i+1}/{len(hospitals)} - {stats['discovered']} found")
                    else:
                        stats['failed'] += 1

                except Exception as e:
                    stats['failed'] += 1
                    logger.debug(f"Error discovering {hospital.name}: {e}")

        if update_db:
            self.db.commit()

        logger.info(f"Discovery complete: {stats['discovered']} found, {stats['urls_updated']} updated")
        return stats

    def _get_hospitals_to_check(self, limit: Optional[int] = None) -> list[Hospital]:
        """Get hospitals that need MRF URL discovery."""
        query = self.db.query(Hospital).filter(
            Hospital.cms_ccn.isnot(None)
        )

        if limit:
            query = query.limit(limit)

        return query.all()

    def _discover_hospital(self, hospital: Hospital) -> DiscoveryResult:
        """Discover MRF URLs for a single hospital."""
        name = hospital.name.lower()
        ccn = hospital.cms_ccn or ''

        # Try known domain patterns first
        domains_to_try = []

        for pattern, domain in self.KNOWN_DOMAINS.items():
            if pattern in name:
                domains_to_try.append(domain)

        # Generate domain from hospital name
        generated_domains = self._generate_domains(hospital.name)
        domains_to_try.extend(generated_domains)

        # Try each domain
        for domain in domains_to_try:
            mrf_urls = self._check_domain(domain)
            if mrf_urls:
                return DiscoveryResult(
                    hospital_id=str(hospital.id),
                    hospital_name=hospital.name,
                    ccn=ccn,
                    domain_found=domain,
                    mrf_urls=mrf_urls,
                    success=True,
                )

        return DiscoveryResult(
            hospital_id=str(hospital.id),
            hospital_name=hospital.name,
            ccn=ccn,
            domain_found=None,
            mrf_urls=[],
            success=False,
        )

    def _generate_domains(self, name: str) -> list[str]:
        """Generate possible domains from hospital name."""
        domains = []

        # Clean name
        clean = name.lower()
        clean = re.sub(r'[^a-z0-9\s]', '', clean)

        # Remove common words
        for word in ['hospital', 'medical center', 'health system', 'healthcare',
                     'health', 'regional', 'community', 'memorial', 'general',
                     'inc', 'llc', 'the', 'of']:
            clean = re.sub(rf'\b{word}\b', '', clean)

        clean = re.sub(r'\s+', ' ', clean).strip()

        # Generate variations
        parts = clean.split()
        if parts:
            # Full name as domain
            full = ''.join(parts)
            domains.append(f"{full}.org")
            domains.append(f"{full}.com")
            domains.append(f"{full}health.org")
            domains.append(f"{full}health.com")

            # First word only
            if len(parts[0]) > 3:
                domains.append(f"{parts[0]}.org")
                domains.append(f"{parts[0]}health.org")

        return domains[:6]  # Limit to 6 attempts

    def _check_domain(self, domain: str) -> list[str]:
        """Check if domain has cms-hpt.txt and parse MRF URLs."""
        txt_urls = [
            f"https://{domain}/cms-hpt.txt",
            f"https://www.{domain}/cms-hpt.txt",
        ]

        for txt_url in txt_urls:
            try:
                response = self.session.get(txt_url, timeout=self.TIMEOUT, allow_redirects=True)

                if response.status_code == 200 and len(response.text) > 50:
                    mrf_urls = self._parse_cms_txt(response.text)
                    if mrf_urls:
                        return mrf_urls

            except requests.RequestException:
                continue

        return []

    def _parse_cms_txt(self, content: str) -> list[str]:
        """Parse MRF URLs from cms-hpt.txt content.

        Handles both formats:
        1. CSV: columns separated by commas
        2. Key-value: mrf-url: https://...
        """
        mrf_urls = []

        lines = content.strip().split('\n')

        for line in lines:
            line = line.strip()
            if not line:
                continue

            # Check for key-value format (mrf-url: https://...)
            if ':' in line and line.lower().startswith(('mrf-url', 'standard-charge')):
                # Extract URL after the colon
                parts = line.split(':', 1)
                if len(parts) == 2:
                    url_part = parts[1].strip()
                    # Handle case where URL has protocol (https://...)
                    if url_part.startswith('//'):
                        url_part = 'https:' + url_part
                    elif url_part.startswith('http'):
                        # URL is already in the value (mrf-url: https://...)
                        pass
                    elif ':' in url_part:
                        # Handle mrf-url:https://... (no space after colon)
                        url_part = url_part.lstrip()

                    if url_part.startswith('http') and self._is_mrf_url(url_part):
                        mrf_urls.append(url_part)
                continue

            # CSV format: parse the line and look for URLs
            parts = self._parse_csv_line(line)
            for part in parts:
                part = part.strip()
                if part.startswith('http') and self._is_mrf_url(part):
                    mrf_urls.append(part)

        return list(set(mrf_urls))  # Dedupe

    def _parse_csv_line(self, line: str) -> list[str]:
        """Parse a CSV line handling quoted fields."""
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

    def _is_mrf_url(self, url: str) -> bool:
        """Check if URL looks like an MRF file."""
        lower = url.lower()
        extensions = ['.json', '.csv', '.xlsx', '.zip', '.xml']
        return any(ext in lower for ext in extensions)

    def _select_best_url(self, urls: list[str]) -> Optional[str]:
        """Select the best MRF URL (prefer JSON)."""
        if not urls:
            return None

        for url in urls:
            if '.json' in url.lower():
                return url

        for url in urls:
            if '.csv' in url.lower():
                return url

        return urls[0]


# CLI runner
if __name__ == "__main__":
    import sys
    sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

    from app.db.database import SessionLocal

    limit = int(sys.argv[1]) if len(sys.argv) > 1 else 100

    db = SessionLocal()
    try:
        discovery = BulkMRFDiscovery(db)
        stats = discovery.discover_all(limit=limit)

        print("\n=== Discovery Results ===")
        for key, value in stats.items():
            print(f"  {key}: {value}")
    finally:
        db.close()
