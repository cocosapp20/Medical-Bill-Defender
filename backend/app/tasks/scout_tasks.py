"""
Scout Tasks - MRF URL Discovery

These tasks hunt for hospital MRF URLs:
1. Check known website patterns for cms-hpt.txt
2. Use Google dorking to find transparency pages
3. Bulk discovery across all hospitals

Queue: heavy_data (lots of HTTP requests, needs rate limiting)
"""

import logging
import time
import re
from datetime import datetime
from typing import Optional, List
from urllib.parse import urlparse

import httpx

from celery import shared_task

from app.db.database import SessionLocal
from app.db.models import Hospital, TaskStatus

logger = logging.getLogger(__name__)


def update_task_progress(task_id: str, progress: int, message: str):
    """Update task progress in the database."""
    db = SessionLocal()
    try:
        task_status = db.query(TaskStatus).filter(
            TaskStatus.celery_task_id == task_id
        ).first()
        if task_status:
            task_status.progress = progress
            task_status.progress_message = message
            db.commit()
    finally:
        db.close()


# Known hospital system domains
HOSPITAL_DOMAIN_MAPPINGS = {
    "hca healthcare": ["hcahealthcare.com"],
    "commonspirit": ["commonspirit.org", "dignityhealth.org", "chi.com"],
    "ascension": ["ascension.org"],
    "trinity health": ["trinity-health.org"],
    "providence": ["providence.org"],
    "advocate": ["advocatehealth.com", "aah.org"],
    "atrium": ["atriumhealth.org"],
    "sutter": ["sutterhealth.org"],
    "kaiser": ["kaiserpermanente.org", "kp.org"],
    "intermountain": ["intermountainhealth.org", "intermountainhealthcare.org"],
    "northwell": ["northwell.edu"],
    "mount sinai": ["mountsinai.org"],
    "cleveland clinic": ["clevelandclinic.org"],
    "mayo": ["mayoclinic.org"],
    "banner": ["bannerhealth.com"],
    "beaumont": ["beaumont.org"],
    "geisinger": ["geisinger.org"],
    "ochsner": ["ochsner.org"],
    "scripps": ["scripps.org"],
    "spectrum": ["spectrumhealth.org"],
    "sharp": ["sharp.com"],
    "ucsf": ["ucsfhealth.org"],
    "ucla": ["uclahealth.org"],
    "cedars": ["cedars-sinai.org"],
    "northwestern": ["nm.org", "northwestern.edu"],
    "duke": ["dukehealth.org"],
    "emory": ["emoryhealthcare.org"],
    "upmc": ["upmc.com"],
    "penn": ["pennmedicine.org"],
    "nyu": ["nyulangone.org"],
    "stanford": ["stanfordhealthcare.org"],
    "johns hopkins": ["hopkinsmedicine.org"],
    "memorial": ["mskcc.org"],
    "md anderson": ["mdanderson.org"],
    "university": ["universityhealth.com"],
}


@shared_task(bind=True, max_retries=2, default_retry_delay=300)
def hunt_missing_url(self, hospital_id: str):
    """
    Hunt for a single hospital's MRF URL.

    Tries multiple strategies:
    1. Check website root for cms-hpt.txt
    2. Check common transparency page URLs
    3. Search for MRF files directly

    Args:
        hospital_id: UUID of the hospital

    Returns:
        dict with discovery results
    """
    db = SessionLocal()
    try:
        logger.info(f"Hunting MRF URL for hospital_id={hospital_id}")

        hospital = db.query(Hospital).filter(Hospital.id == hospital_id).first()
        if not hospital:
            raise ValueError(f"Hospital not found: {hospital_id}")

        if hospital.mrf_url:
            logger.info(f"Hospital {hospital.name} already has MRF URL")
            return {
                "status": "skipped",
                "reason": "already_has_url",
                "mrf_url": hospital.mrf_url,
            }

        # Try to find the URL
        found_url = None
        discovery_method = None

        # Strategy 1: Check website for cms-hpt.txt
        if hospital.website_url:
            found_url = _check_cms_hpt_txt(hospital.website_url)
            if found_url:
                discovery_method = "cms-hpt.txt"

        # Strategy 2: Derive domain from hospital name and check
        if not found_url:
            domains = _derive_domains_from_name(hospital.name)
            for domain in domains:
                found_url = _check_cms_hpt_txt(f"https://{domain}")
                if found_url:
                    discovery_method = f"derived_domain:{domain}"
                    break

        # Strategy 3: Check common transparency page patterns
        if not found_url and hospital.website_url:
            found_url = _check_transparency_pages(hospital.website_url)
            if found_url:
                discovery_method = "transparency_page"

        if found_url:
            # Validate the URL
            if _validate_mrf_url(found_url):
                hospital.mrf_url = found_url
                db.commit()

                logger.info(f"Found MRF URL for {hospital.name}: {found_url}")

                return {
                    "status": "success",
                    "hospital_id": str(hospital_id),
                    "hospital_name": hospital.name,
                    "mrf_url": found_url,
                    "discovery_method": discovery_method,
                }

        logger.info(f"No MRF URL found for {hospital.name}")

        return {
            "status": "not_found",
            "hospital_id": str(hospital_id),
            "hospital_name": hospital.name,
        }

    except Exception as e:
        logger.error(f"Hunt failed for {hospital_id}: {e}")
        raise self.retry(exc=e)

    finally:
        db.close()


def _check_cms_hpt_txt(base_url: str) -> Optional[str]:
    """Check for cms-hpt.txt at website root."""
    try:
        parsed = urlparse(base_url)
        root_url = f"{parsed.scheme or 'https'}://{parsed.netloc}"
        cms_url = f"{root_url}/cms-hpt.txt"

        with httpx.Client(timeout=10, follow_redirects=True) as client:
            response = client.get(cms_url)

            if response.status_code == 200:
                content = response.text

                # Parse the cms-hpt.txt file
                urls = _parse_cms_txt(content)

                # Return the first valid MRF URL
                for url in urls:
                    if _is_likely_mrf_url(url):
                        return url

    except Exception as e:
        logger.debug(f"cms-hpt.txt check failed for {base_url}: {e}")

    return None


def _parse_cms_txt(content: str) -> List[str]:
    """Parse a cms-hpt.txt file and extract URLs."""
    urls = []

    for line in content.split("\n"):
        line = line.strip()

        if not line or line.startswith("#"):
            continue

        # Handle key-value format (mrf-url: https://...)
        if ":" in line and line.lower().startswith(("mrf-url", "standard-charge")):
            parts = line.split(":", 1)
            if len(parts) == 2:
                url = parts[1].strip()
                if url.startswith("http"):
                    urls.append(url)
        # Handle plain URL format
        elif line.startswith("http"):
            urls.append(line)

    return urls


def _derive_domains_from_name(hospital_name: str) -> List[str]:
    """Derive possible domains from hospital name."""
    domains = []
    name_lower = hospital_name.lower()

    # Check known mappings
    for pattern, mapped_domains in HOSPITAL_DOMAIN_MAPPINGS.items():
        if pattern in name_lower:
            domains.extend(mapped_domains)

    # Try to generate domain from name
    # Remove common suffixes
    clean_name = re.sub(
        r"\b(hospital|medical center|health system|healthcare|health|regional|community)\b",
        "",
        name_lower,
        flags=re.IGNORECASE
    ).strip()

    # Create domain guesses
    words = clean_name.split()
    if words:
        # First word + health variations
        first = words[0].replace(" ", "")
        domains.extend([
            f"{first}health.org",
            f"{first}health.com",
            f"{first}hospital.org",
            f"{first}hospital.com",
            f"{first}.org",
            f"{first}.com",
        ])

    return domains[:10]  # Limit to 10 attempts


def _check_transparency_pages(base_url: str) -> Optional[str]:
    """Check common transparency page URLs."""
    parsed = urlparse(base_url)
    root_url = f"{parsed.scheme or 'https'}://{parsed.netloc}"

    common_paths = [
        "/price-transparency",
        "/pricing",
        "/patients/price-transparency",
        "/patients/billing/pricing",
        "/financial-services/price-transparency",
        "/transparency",
        "/chargemaster",
        "/standard-charges",
    ]

    with httpx.Client(timeout=10, follow_redirects=True) as client:
        for path in common_paths:
            try:
                url = f"{root_url}{path}"
                response = client.get(url)

                if response.status_code == 200:
                    # Search page content for MRF links
                    mrf_url = _find_mrf_link_in_html(response.text, root_url)
                    if mrf_url:
                        return mrf_url

                time.sleep(0.5)  # Rate limiting

            except Exception:
                continue

    return None


def _find_mrf_link_in_html(html: str, base_url: str) -> Optional[str]:
    """Find MRF file links in HTML content."""
    # Look for links to JSON files with common MRF patterns
    patterns = [
        r'href=["\']([^"\']+\.json)["\']',
        r'href=["\']([^"\']+standard[_-]?charges[^"\']*\.json)["\']',
        r'href=["\']([^"\']+machine[_-]?readable[^"\']*\.json)["\']',
        r'href=["\']([^"\']+mrf[^"\']*\.json)["\']',
    ]

    for pattern in patterns:
        matches = re.findall(pattern, html, re.IGNORECASE)
        for match in matches:
            # Make absolute URL if relative
            if match.startswith("/"):
                parsed = urlparse(base_url)
                match = f"{parsed.scheme}://{parsed.netloc}{match}"
            elif not match.startswith("http"):
                match = f"{base_url.rstrip('/')}/{match}"

            if _is_likely_mrf_url(match):
                return match

    return None


def _is_likely_mrf_url(url: str) -> bool:
    """Check if URL is likely a valid MRF file."""
    url_lower = url.lower()

    # Must be JSON or CSV
    if not any(ext in url_lower for ext in [".json", ".csv", ".json.gz", ".csv.gz"]):
        return False

    # Should contain pricing-related terms
    pricing_terms = ["charge", "price", "rate", "mrf", "transparency", "cms"]
    return any(term in url_lower for term in pricing_terms)


def _validate_mrf_url(url: str) -> bool:
    """Validate that a URL actually points to an MRF file."""
    try:
        with httpx.Client(timeout=10, follow_redirects=True) as client:
            # Just check headers, don't download full file
            response = client.head(url)

            if response.status_code == 200:
                content_type = response.headers.get("content-type", "")
                return any(t in content_type for t in ["json", "csv", "octet-stream", "gzip"])

    except Exception as e:
        logger.debug(f"URL validation failed for {url}: {e}")

    return False


@shared_task(bind=True, soft_time_limit=86400, time_limit=90000)
def bulk_mrf_discovery(
    self,
    limit: Optional[int] = None,
    skip_with_urls: bool = True,
):
    """
    Bulk discovery of MRF URLs across all hospitals.

    Runs weekly via Celery Beat.

    Args:
        limit: Maximum number of hospitals to check
        skip_with_urls: Skip hospitals that already have MRF URLs
    """
    db = SessionLocal()
    try:
        logger.info("Starting bulk MRF discovery")
        update_task_progress(self.request.id, 1, "Querying hospitals...")

        # Get hospitals to check
        query = db.query(Hospital)

        if skip_with_urls:
            query = query.filter(Hospital.mrf_url.is_(None))

        if limit:
            query = query.limit(limit)

        hospitals = query.all()
        total = len(hospitals)

        logger.info(f"Checking {total} hospitals for MRF URLs")

        stats = {
            "total": total,
            "found": 0,
            "not_found": 0,
            "errors": 0,
            "new_urls": [],
        }

        for i, hospital in enumerate(hospitals):
            progress = int(1 + (i / total) * 98)
            update_task_progress(
                self.request.id,
                progress,
                f"[{i+1}/{total}] Checking {hospital.name[:30]}..."
            )

            try:
                # Try to find URL
                found_url = None

                if hospital.website_url:
                    found_url = _check_cms_hpt_txt(hospital.website_url)

                if not found_url:
                    domains = _derive_domains_from_name(hospital.name)
                    for domain in domains[:3]:  # Limit domain checks
                        found_url = _check_cms_hpt_txt(f"https://{domain}")
                        if found_url:
                            break
                        time.sleep(0.5)

                if found_url and _validate_mrf_url(found_url):
                    hospital.mrf_url = found_url
                    db.commit()

                    stats["found"] += 1
                    stats["new_urls"].append({
                        "hospital": hospital.name,
                        "url": found_url[:100],
                    })

                    logger.info(f"Found MRF URL for {hospital.name}")
                else:
                    stats["not_found"] += 1

            except Exception as e:
                stats["errors"] += 1
                logger.debug(f"Error checking {hospital.name}: {e}")

            # Rate limiting - be respectful
            time.sleep(1)

        update_task_progress(self.request.id, 100, "Discovery complete!")

        # Keep only first 50 new URLs in response
        stats["new_urls"] = stats["new_urls"][:50]

        logger.info(f"Bulk discovery complete: {stats}")

        return stats

    finally:
        db.close()
