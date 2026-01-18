"""
MRF URL Harvester - Populates hospital MRF URLs from open-source datasets.

Sources:
- TPAFS/transparency-data: https://github.com/TPAFS/transparency-data
"""

import csv
import logging
from dataclasses import dataclass
from typing import Optional
import requests
from sqlalchemy.orm import Session

from app.db.models import Hospital

logger = logging.getLogger(__name__)


@dataclass
class MRFLink:
    """Parsed MRF link from TPAFS dataset."""
    ccn: str
    hospital_name: str
    mrf_url: str
    url_status: str
    file_format: str
    state: str


class MRFUrlHarvester:
    """Harvest MRF URLs from open-source datasets and populate hospitals table."""

    TPAFS_URL = "https://raw.githubusercontent.com/TPAFS/transparency-data/main/price_transparency/hospitals/machine_readable_links.csv"

    def __init__(self, db: Session):
        self.db = db

    def harvest_all(self) -> dict:
        """Download MRF URLs and update hospitals table."""
        stats = {
            "total_links": 0,
            "active_links": 0,
            "matched": 0,
            "updated": 0,
            "json_format": 0,
            "no_match": 0,
            "already_has_url": 0,
        }

        # Download and parse CSV
        logger.info("Downloading MRF links from TPAFS...")
        links = self._download_tpafs_links()
        stats["total_links"] = len(links)

        # Filter to active URLs only
        active_links = [l for l in links if l.url_status == "up"]
        stats["active_links"] = len(active_links)

        # Prioritize JSON format (our parser handles it best)
        json_links = [l for l in active_links if l.file_format in ("json", "zip/json")]
        stats["json_format"] = len(json_links)

        logger.info(f"Found {len(active_links)} active links, {len(json_links)} in JSON format")

        # Build CCN lookup map from database
        hospitals = self.db.query(Hospital).filter(Hospital.cms_ccn.isnot(None)).all()
        ccn_map = {h.cms_ccn.strip(): h for h in hospitals}
        logger.info(f"Loaded {len(ccn_map)} hospitals with CCNs from database")

        # Match and update - prioritize JSON format
        for link in json_links + [l for l in active_links if l not in json_links]:
            ccn = link.ccn.strip() if link.ccn else None
            if not ccn:
                continue

            hospital = ccn_map.get(ccn)
            if not hospital:
                stats["no_match"] += 1
                continue

            stats["matched"] += 1

            # Skip if already has URL (unless upgrading to JSON)
            if hospital.mrf_url:
                if link.file_format in ("json", "zip/json") and ".json" not in hospital.mrf_url.lower():
                    # Upgrade to JSON format
                    pass
                else:
                    stats["already_has_url"] += 1
                    continue

            # Update hospital with MRF URL
            hospital.mrf_url = link.mrf_url
            stats["updated"] += 1

        self.db.commit()
        logger.info(f"Updated {stats['updated']} hospitals with MRF URLs")

        return stats

    def _download_tpafs_links(self) -> list[MRFLink]:
        """Download and parse TPAFS CSV."""
        response = requests.get(self.TPAFS_URL, timeout=60)
        response.raise_for_status()

        links = []
        lines = response.text.splitlines()
        reader = csv.DictReader(lines)

        for row in reader:
            mrf_url = row.get("machine_readable_url", "").strip()
            if not mrf_url:
                continue

            links.append(MRFLink(
                ccn=row.get("ccn", "").strip(),
                hospital_name=row.get("reporting_entity_name_common", "").strip(),
                mrf_url=mrf_url,
                url_status=row.get("machine_readable_url_status", "").strip(),
                file_format=row.get("file_format", "").strip(),
                state=row.get("state_or_region", "").strip(),
            ))

        return links

    def get_hospitals_with_urls(self, format_filter: Optional[str] = None) -> list[Hospital]:
        """Get hospitals that have MRF URLs."""
        query = self.db.query(Hospital).filter(Hospital.mrf_url.isnot(None))

        if format_filter == "json":
            query = query.filter(
                Hospital.mrf_url.ilike("%.json") | Hospital.mrf_url.ilike("%.json.%")
            )

        return query.all()

    def get_hospitals_without_urls(self) -> list[Hospital]:
        """Get hospitals that need MRF URLs."""
        return self.db.query(Hospital).filter(
            Hospital.cms_ccn.isnot(None),
            Hospital.mrf_url.is_(None)
        ).all()
