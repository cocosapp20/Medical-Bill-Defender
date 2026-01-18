"""
Hospital name matching service using fuzzy string matching.

This module helps users find the correct hospital by:
1. Fuzzy matching extracted provider names to hospitals in our database
2. Providing autocomplete suggestions as users type
3. Matching common abbreviations and variations (e.g., "St." vs "Saint")
"""

from dataclasses import dataclass
from typing import Optional
from uuid import UUID

import structlog
from rapidfuzz import fuzz, process
from rapidfuzz.distance import Levenshtein
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.db.models import Hospital, HospitalLocation, HospitalSystem

logger = structlog.get_logger()


@dataclass
class HospitalMatch:
    """A matched hospital result."""

    hospital_id: str
    name: str
    system_name: Optional[str]
    address: Optional[str]
    city: Optional[str]
    state: Optional[str]
    zip_code: Optional[str]
    match_score: float  # 0-100, higher is better
    match_type: str  # exact, fuzzy, alias, partial


# Common hospital name variations to normalize
NAME_NORMALIZATIONS = {
    # Abbreviations
    "st.": "saint",
    "st ": "saint ",
    "mt.": "mount",
    "mt ": "mount ",
    "dr.": "doctor",
    "dr ": "doctor ",
    # Common words to standardize
    "hosp.": "hospital",
    "hosp ": "hospital ",
    "med.": "medical",
    "med ": "medical ",
    "ctr.": "center",
    "ctr ": "center ",
    "ctr": "center",
    "cntr": "center",
    "hlth": "health",
    "svcs": "services",
    "svc": "service",
    "reg.": "regional",
    "reg ": "regional ",
    "univ.": "university",
    "univ ": "university ",
    "mem.": "memorial",
    "mem ": "memorial ",
    "comm.": "community",
    "comm ": "community ",
    "natl": "national",
    "intl": "international",
    # Directional
    "n.": "north",
    "s.": "south",
    "e.": "east",
    "w.": "west",
    "ne ": "northeast ",
    "nw ": "northwest ",
    "se ": "southeast ",
    "sw ": "southwest ",
}

# Words to remove when matching (common but not distinctive)
STOPWORDS = {
    "the", "of", "and", "a", "an", "inc", "inc.", "llc", "llp",
    "corporation", "corp", "corp.", "company", "co", "co.",
    "associates", "assoc", "assoc.", "group", "partners",
}


class HospitalMatchingService:
    """
    Service for matching hospital names using fuzzy string matching.

    Uses rapidfuzz for high-performance fuzzy matching with support for:
    - Exact matches (score 100)
    - Fuzzy matches using token set ratio (handles word reordering)
    - Partial matches for substring matching
    - Normalized matching (handles abbreviations like St. vs Saint)
    """

    # Minimum score to consider a match
    MIN_MATCH_SCORE = 60

    # Score thresholds for match quality
    EXACT_THRESHOLD = 95
    GOOD_THRESHOLD = 80
    FAIR_THRESHOLD = 70

    def __init__(self, db: Session):
        self.db = db
        self._hospital_cache = None
        self._cache_size = 0

    def _normalize_name(self, name: str) -> str:
        """
        Normalize hospital name for better matching.

        Handles:
        - Case normalization
        - Common abbreviations (St. -> Saint)
        - Stopword removal
        - Extra whitespace
        """
        if not name:
            return ""

        normalized = name.lower().strip()

        # Apply normalizations
        for abbrev, full in NAME_NORMALIZATIONS.items():
            normalized = normalized.replace(abbrev, full)

        # Remove stopwords
        words = normalized.split()
        words = [w for w in words if w not in STOPWORDS]
        normalized = " ".join(words)

        # Clean up whitespace
        normalized = " ".join(normalized.split())

        return normalized

    def _build_hospital_cache(self) -> list[tuple[str, dict]]:
        """
        Build a cache of hospital names for fuzzy matching.

        Returns list of (normalized_name, hospital_data) tuples.
        """
        hospitals = (
            self.db.query(Hospital)
            .outerjoin(HospitalSystem)
            .outerjoin(HospitalLocation)
            .filter(Hospital.name.isnot(None))
            .all()
        )

        cache = []
        for hospital in hospitals:
            # Get primary location
            primary_location = None
            for loc in hospital.locations:
                if loc.is_primary:
                    primary_location = loc
                    break
            if not primary_location and hospital.locations:
                primary_location = hospital.locations[0]

            hospital_data = {
                "id": str(hospital.id),
                "name": hospital.name,
                "system_name": hospital.system.name if hospital.system else None,
                "address": primary_location.address_line1 if primary_location else None,
                "city": primary_location.city if primary_location else None,
                "state": primary_location.state if primary_location else None,
                "zip_code": primary_location.zip_code if primary_location else None,
            }

            # Add the hospital name
            normalized = self._normalize_name(hospital.name)
            if normalized:
                cache.append((normalized, hospital_data))

            # Also add system name as an alias if different
            if hospital.system and hospital.system.name != hospital.name:
                system_normalized = self._normalize_name(hospital.system.name)
                if system_normalized:
                    cache.append((system_normalized, hospital_data))

        self._hospital_cache = cache
        self._cache_size = len(hospitals)

        logger.info(
            "Hospital cache built",
            hospital_count=len(hospitals),
            cache_entries=len(cache)
        )

        return cache

    def _get_cache(self) -> list[tuple[str, dict]]:
        """Get or build the hospital cache."""
        if self._hospital_cache is None:
            self._build_hospital_cache()
        return self._hospital_cache

    def search_hospitals(
        self,
        query: str,
        limit: int = 10,
        state: Optional[str] = None,
        city: Optional[str] = None,
    ) -> list[HospitalMatch]:
        """
        Search for hospitals matching the query string.

        Uses multiple matching strategies:
        1. Exact match (after normalization)
        2. Token set ratio (handles word reordering)
        3. Partial ratio (handles substrings)
        4. Database LIKE query as fallback

        Args:
            query: The search query (hospital name or partial name)
            limit: Maximum number of results to return
            state: Optional state filter (2-letter code)
            city: Optional city filter

        Returns:
            List of HospitalMatch objects sorted by match score (highest first)
        """
        if not query or len(query.strip()) < 2:
            return []

        query = query.strip()
        normalized_query = self._normalize_name(query)

        logger.debug(
            "Searching hospitals",
            query=query,
            normalized=normalized_query,
            state=state,
            city=city
        )

        # Get cache and filter by state/city if specified
        cache = self._get_cache()

        if state or city:
            filtered_cache = []
            for name, data in cache:
                if state and data.get("state", "").upper() != state.upper():
                    continue
                if city and city.lower() not in (data.get("city") or "").lower():
                    continue
                filtered_cache.append((name, data))
            cache = filtered_cache

        if not cache:
            # Fallback to database search
            return self._database_search(query, limit, state, city)

        # Use rapidfuzz to find best matches
        names = [name for name, _ in cache]

        # Get top matches using token_set_ratio (handles word reordering)
        matches = process.extract(
            normalized_query,
            names,
            scorer=fuzz.token_set_ratio,
            limit=limit * 2  # Get extra to filter
        )

        results = []
        seen_ids = set()

        for matched_name, score, idx in matches:
            if score < self.MIN_MATCH_SCORE:
                continue

            _, hospital_data = cache[idx]
            hospital_id = hospital_data["id"]

            # Skip duplicates (same hospital matched via different names)
            if hospital_id in seen_ids:
                continue
            seen_ids.add(hospital_id)

            # Determine match type
            if score >= self.EXACT_THRESHOLD:
                match_type = "exact"
            elif score >= self.GOOD_THRESHOLD:
                match_type = "fuzzy"
            elif score >= self.FAIR_THRESHOLD:
                match_type = "partial"
            else:
                match_type = "weak"

            results.append(HospitalMatch(
                hospital_id=hospital_id,
                name=hospital_data["name"],
                system_name=hospital_data.get("system_name"),
                address=hospital_data.get("address"),
                city=hospital_data.get("city"),
                state=hospital_data.get("state"),
                zip_code=hospital_data.get("zip_code"),
                match_score=score,
                match_type=match_type,
            ))

            if len(results) >= limit:
                break

        logger.info(
            "Hospital search completed",
            query=query,
            results_count=len(results),
            top_score=results[0].match_score if results else 0
        )

        return results

    def _database_search(
        self,
        query: str,
        limit: int,
        state: Optional[str] = None,
        city: Optional[str] = None,
    ) -> list[HospitalMatch]:
        """
        Fallback database search using LIKE queries.

        Used when cache is empty or for fresh queries.
        """
        search_pattern = f"%{query}%"

        base_query = (
            self.db.query(Hospital)
            .outerjoin(HospitalLocation)
            .filter(
                or_(
                    Hospital.name.ilike(search_pattern),
                    HospitalSystem.name.ilike(search_pattern),
                )
            )
        )

        if state:
            base_query = base_query.filter(
                HospitalLocation.state.ilike(state)
            )

        if city:
            base_query = base_query.filter(
                HospitalLocation.city.ilike(f"%{city}%")
            )

        hospitals = base_query.limit(limit).all()

        results = []
        for hospital in hospitals:
            primary_location = None
            for loc in hospital.locations:
                if loc.is_primary:
                    primary_location = loc
                    break
            if not primary_location and hospital.locations:
                primary_location = hospital.locations[0]

            # Calculate a simple match score
            name_lower = hospital.name.lower()
            query_lower = query.lower()
            if query_lower == name_lower:
                score = 100.0
            elif query_lower in name_lower:
                score = 80.0
            else:
                score = 60.0

            results.append(HospitalMatch(
                hospital_id=str(hospital.id),
                name=hospital.name,
                system_name=hospital.system.name if hospital.system else None,
                address=primary_location.address_line1 if primary_location else None,
                city=primary_location.city if primary_location else None,
                state=primary_location.state if primary_location else None,
                zip_code=primary_location.zip_code if primary_location else None,
                match_score=score,
                match_type="database",
            ))

        return results

    def match_provider_name(
        self,
        provider_name: str,
        state: Optional[str] = None,
        city: Optional[str] = None,
    ) -> Optional[HospitalMatch]:
        """
        Match an extracted provider name to a hospital in our database.

        This is used to link bills to hospitals after OCR extraction.

        Args:
            provider_name: The provider name extracted from the bill
            state: Optional state to narrow the search
            city: Optional city to narrow the search

        Returns:
            The best matching hospital if score >= 80, else None
        """
        if not provider_name:
            return None

        matches = self.search_hospitals(
            query=provider_name,
            limit=1,
            state=state,
            city=city,
        )

        if matches and matches[0].match_score >= self.GOOD_THRESHOLD:
            logger.info(
                "Provider matched to hospital",
                provider_name=provider_name,
                hospital_name=matches[0].name,
                score=matches[0].match_score
            )
            return matches[0]

        logger.warning(
            "No confident hospital match found",
            provider_name=provider_name,
            top_score=matches[0].match_score if matches else 0
        )
        return None

    def get_suggestions(
        self,
        partial_query: str,
        limit: int = 5,
        state: Optional[str] = None,
    ) -> list[dict]:
        """
        Get autocomplete suggestions for a partial hospital name.

        Optimized for fast typing feedback in the UI.

        Args:
            partial_query: Partial hospital name (min 2 chars)
            limit: Maximum suggestions to return
            state: Optional state filter

        Returns:
            List of suggestion dicts with id, name, location
        """
        if len(partial_query) < 2:
            return []

        matches = self.search_hospitals(
            query=partial_query,
            limit=limit,
            state=state,
        )

        return [
            {
                "id": m.hospital_id,
                "name": m.name,
                "location": f"{m.city}, {m.state}" if m.city and m.state else m.state or "",
                "score": m.match_score,
            }
            for m in matches
        ]

    def invalidate_cache(self) -> None:
        """Invalidate the hospital cache (call after hospital data changes)."""
        self._hospital_cache = None
        self._cache_size = 0
        logger.info("Hospital cache invalidated")
