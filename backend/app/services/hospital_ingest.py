"""
Hospital Data Ingestion Service

Data Pipeline:
1. CMS Hospital General Information API → CCN, Name, Address, Quality Ratings
2. Geocode addresses to get lat/long coordinates
3. Use CCN to query price transparency files

Sources:
- CMS Hospital General Information: https://data.cms.gov/provider-data/dataset/xubh-q36u
- CMS Provider of Services: https://data.cms.gov/provider-characteristics/hospitals-and-other-facilities/provider-of-services-file-hospital-non-hospital-facilities
"""

import json
import logging
import re
import uuid
from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal
from typing import Optional
from urllib.request import urlopen, Request
from urllib.parse import quote

from sqlalchemy.orm import Session

from app.db.models import Hospital, HospitalLocation, HospitalSystem

logger = logging.getLogger(__name__)

# CMS Hospital General Information API
# This provides CCN, name, address, quality ratings, and more
CMS_HOSPITAL_API = "https://data.cms.gov/provider-data/api/1/datastore/query/xubh-q36u/0"


@dataclass
class CMSHospital:
    """Hospital record from CMS Hospital General Information dataset."""
    ccn: str  # facility_id = CMS Certification Number (6-digit)
    name: str
    address: str
    city: str
    state: str
    zip_code: str
    county: Optional[str]
    telephone: Optional[str]
    hospital_type: str
    ownership: str
    emergency_services: bool
    overall_rating: Optional[int]
    birthing_friendly: bool


class HospitalIngestService:
    """Service for ingesting hospital data from CMS APIs."""

    def __init__(self, db: Session):
        self.db = db
        self._state_systems: dict[str, HospitalSystem] = {}

    def ingest_all(self) -> dict:
        """
        Run the full ingestion pipeline:
        1. Download CMS Hospital General Information
        2. Load into database with CCN as the primary key
        """
        logger.info("Starting hospital data ingestion pipeline")

        # Step 1: Download CMS Hospital data
        logger.info("Downloading CMS Hospital General Information...")
        hospitals = self._download_cms_hospitals()
        logger.info(f"Downloaded {len(hospitals)} hospitals from CMS")

        # Step 2: Load into database
        logger.info("Loading hospitals into database...")
        stats = self._load_hospitals(hospitals)

        logger.info(f"Ingestion complete: {stats}")
        return stats

    def _download_cms_hospitals(self) -> list[CMSHospital]:
        """Download all hospitals from CMS Hospital General Information API."""
        hospitals = []
        offset = 0
        limit = 500  # API max per request

        while True:
            url = f"{CMS_HOSPITAL_API}?limit={limit}&offset={offset}"
            logger.info(f"Fetching hospitals offset={offset}...")

            try:
                req = Request(url, headers={'User-Agent': 'MedicalBillDefender/1.0'})
                with urlopen(req, timeout=60) as response:
                    data = json.loads(response.read().decode('utf-8'))

                results = data.get('results', [])
                if not results:
                    break

                for row in results:
                    ccn = row.get('facility_id', '')
                    if not ccn or len(ccn) < 6:
                        continue

                    # Parse overall rating
                    rating_str = row.get('hospital_overall_rating', '')
                    rating = None
                    if rating_str and rating_str.isdigit():
                        rating = int(rating_str)

                    hospital = CMSHospital(
                        ccn=ccn,
                        name=self._clean_name(row.get('facility_name', '')),
                        address=row.get('address', ''),
                        city=row.get('citytown', ''),
                        state=row.get('state', ''),
                        zip_code=str(row.get('zip_code', ''))[:5],
                        county=row.get('countyparish'),
                        telephone=row.get('telephone_number'),
                        hospital_type=row.get('hospital_type', ''),
                        ownership=row.get('hospital_ownership', ''),
                        emergency_services=row.get('emergency_services', '').upper() == 'YES',
                        overall_rating=rating,
                        birthing_friendly=row.get('meets_criteria_for_birthing_friendly_designation', '') == 'Y',
                    )
                    hospitals.append(hospital)

                offset += limit

                # Safety check
                if offset > 20000:
                    break

            except Exception as e:
                logger.error(f"Error downloading CMS data at offset {offset}: {e}")
                break

        return hospitals

    def _clean_name(self, name: str) -> str:
        """Clean hospital name."""
        if not name:
            return ""
        # Normalize whitespace
        name = re.sub(r'\s+', ' ', name).strip()
        # Title case for better display
        return name.title() if name.isupper() else name

    def _load_hospitals(self, hospitals: list[CMSHospital]) -> dict:
        """Load hospitals into database."""
        stats = {
            'total': len(hospitals),
            'inserted': 0,
            'updated': 0,
            'errors': 0,
        }

        for cms in hospitals:
            try:
                # Get or create state system
                system = self._get_or_create_state_system(cms.state)

                # Check if hospital exists by CCN
                existing = self.db.query(Hospital).filter(
                    Hospital.cms_ccn == cms.ccn
                ).first()

                if not existing:
                    # Create new hospital
                    hospital = Hospital(
                        id=uuid.uuid4(),
                        system_id=system.id,
                        name=cms.name,
                        cms_ccn=cms.ccn,
                        facility_type=self._map_facility_type(cms.hospital_type),
                        owner_type=self._map_ownership(cms.ownership),
                        telephone=cms.telephone,
                        ccn_match_method='direct',  # CCN comes directly from CMS
                        ccn_match_score=Decimal('100.0'),
                    )
                    self.db.add(hospital)
                    self.db.flush()

                    # Create location
                    location = HospitalLocation(
                        id=uuid.uuid4(),
                        hospital_id=hospital.id,
                        address_line1=cms.address,
                        city=cms.city,
                        state=cms.state,
                        zip_code=cms.zip_code,
                        is_primary=True,
                    )
                    self.db.add(location)

                    stats['inserted'] += 1
                else:
                    # Update existing hospital
                    existing.name = cms.name or existing.name
                    existing.facility_type = self._map_facility_type(cms.hospital_type)
                    existing.owner_type = self._map_ownership(cms.ownership)
                    existing.telephone = cms.telephone or existing.telephone

                    # Ensure CCN match info is set
                    if not existing.ccn_match_method:
                        existing.ccn_match_method = 'direct'
                        existing.ccn_match_score = Decimal('100.0')

                    # Update location if exists
                    if existing.locations:
                        loc = existing.locations[0]
                        loc.address_line1 = cms.address or loc.address_line1
                        loc.city = cms.city or loc.city
                        loc.state = cms.state or loc.state
                        loc.zip_code = cms.zip_code or loc.zip_code
                    else:
                        # Create location if missing
                        location = HospitalLocation(
                            id=uuid.uuid4(),
                            hospital_id=existing.id,
                            address_line1=cms.address,
                            city=cms.city,
                            state=cms.state,
                            zip_code=cms.zip_code,
                            is_primary=True,
                        )
                        self.db.add(location)

                    stats['updated'] += 1

            except Exception as e:
                logger.error(f"Error loading hospital {cms.name} ({cms.ccn}): {e}")
                stats['errors'] += 1

        self.db.commit()
        return stats

    def _get_or_create_state_system(self, state: str) -> HospitalSystem:
        """Get or create a hospital system for a state."""
        state = state.upper()

        if state in self._state_systems:
            return self._state_systems[state]

        # Check if exists in DB
        system = self.db.query(HospitalSystem).filter(
            HospitalSystem.name == f"{state} Hospitals"
        ).first()

        if not system:
            system = HospitalSystem(
                id=uuid.uuid4(),
                name=f"{state} Hospitals",
            )
            self.db.add(system)
            self.db.flush()

        self._state_systems[state] = system
        return system

    def _map_facility_type(self, cms_type: str) -> str:
        """Map CMS hospital type to our facility type."""
        type_map = {
            'acute care hospitals': 'general',
            'critical access hospitals': 'critical_access',
            'childrens': 'childrens',
            'psychiatric': 'psychiatric',
            'long term care hospital (ltch)': 'long_term',
            'rehabilitation hospital': 'rehabilitation',
        }
        return type_map.get(cms_type.lower(), 'general')

    def _map_ownership(self, cms_ownership: str) -> str:
        """Map CMS ownership type to our owner type."""
        ownership = cms_ownership.lower()
        if 'government' in ownership:
            return 'GOVERNMENT'
        elif 'proprietary' in ownership:
            return 'PROPRIETARY'
        elif 'church' in ownership or 'religious' in ownership:
            return 'RELIGIOUS'
        elif 'non-profit' in ownership or 'voluntary' in ownership:
            return 'NON-PROFIT'
        elif 'physician' in ownership:
            return 'PHYSICIAN'
        else:
            return 'OTHER'


# Geocoding helper for future use
async def geocode_address(address: str, city: str, state: str, zip_code: str) -> Optional[tuple]:
    """
    Geocode an address to lat/long coordinates.

    This uses the Census Geocoder (free, no API key required).
    For production, consider using Google Maps, Mapbox, or other services.
    """
    full_address = f"{address}, {city}, {state} {zip_code}"
    encoded = quote(full_address)

    url = f"https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address={encoded}&benchmark=2020&format=json"

    try:
        req = Request(url, headers={'User-Agent': 'MedicalBillDefender/1.0'})
        with urlopen(req, timeout=10) as response:
            data = json.loads(response.read().decode('utf-8'))

        matches = data.get('result', {}).get('addressMatches', [])
        if matches:
            coords = matches[0].get('coordinates', {})
            return (coords.get('y'), coords.get('x'))  # lat, lon

    except Exception as e:
        logger.warning(f"Geocoding failed for {full_address}: {e}")

    return None


# CLI runner
if __name__ == "__main__":
    import sys
    sys.path.insert(0, '/Users/coltsapp/medical-bill-defender/backend')

    logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')

    from app.db.database import SessionLocal

    db = SessionLocal()
    try:
        service = HospitalIngestService(db)
        stats = service.ingest_all()
        print(f"\nIngestion Results:\n{json.dumps(stats, indent=2)}")
    finally:
        db.close()
