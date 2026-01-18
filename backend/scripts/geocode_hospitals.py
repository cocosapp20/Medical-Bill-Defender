#!/usr/bin/env python3
"""Geocode hospital addresses using US Census Geocoding API."""

import psycopg2
import requests
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed

# Database connection
conn = psycopg2.connect(
    host="localhost",
    port=5432,
    database="medical_bill_defender",
    user="mbd_user",
    password="mbd_password"
)

CENSUS_API = "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress"

def geocode_address(address, city, state, zip_code):
    """Geocode a single address using Census API."""
    full_address = f"{address}, {city}, {state} {zip_code}"
    params = {
        "address": full_address,
        "benchmark": "2020",
        "format": "json"
    }

    try:
        response = requests.get(CENSUS_API, params=params, timeout=10)
        data = response.json()

        matches = data.get("result", {}).get("addressMatches", [])
        if matches:
            coords = matches[0].get("coordinates", {})
            lat = coords.get("y")
            lon = coords.get("x")
            if lat and lon:
                return (lat, lon)
    except Exception as e:
        pass

    return None

def get_hospitals_to_geocode(cur):
    """Get all hospitals that need geocoding."""
    cur.execute("""
        SELECT hl.id, hl.address_line1, hl.city, hl.state, hl.zip_code, h.name
        FROM hospital_locations hl
        JOIN hospitals h ON h.id = hl.hospital_id
        WHERE hl.is_primary = true
        ORDER BY h.name
    """)
    return cur.fetchall()

def update_coordinates(cur, location_id, lat, lon):
    """Update coordinates for a location."""
    cur.execute("""
        UPDATE hospital_locations
        SET latitude = %s, longitude = %s
        WHERE id = %s
    """, (lat, lon, location_id))

def geocode_single(row):
    """Geocode a single hospital row."""
    loc_id, address, city, state, zip_code, name = row
    coords = geocode_address(address or "", city or "", state or "", zip_code or "")
    return (loc_id, name, coords)

def main():
    cur = conn.cursor()

    # Get all hospitals
    hospitals = get_hospitals_to_geocode(cur)
    print(f"Found {len(hospitals)} hospitals to geocode")

    # Process in batches with threading for speed
    successful = 0
    failed = 0
    batch_size = 50

    for i in range(0, len(hospitals), batch_size):
        batch = hospitals[i:i+batch_size]

        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = {executor.submit(geocode_single, row): row for row in batch}

            for future in as_completed(futures):
                loc_id, name, coords = future.result()

                if coords:
                    lat, lon = coords
                    update_coordinates(cur, loc_id, lat, lon)
                    successful += 1
                else:
                    failed += 1

        conn.commit()
        print(f"Processed {min(i + batch_size, len(hospitals))}/{len(hospitals)} - Success: {successful}, Failed: {failed}")

        # Small delay to be nice to the API
        time.sleep(0.5)

    print(f"\nGeocoding complete!")
    print(f"Successfully geocoded: {successful}")
    print(f"Failed to geocode: {failed}")

    # Verify results
    cur.execute("""
        SELECT COUNT(*) FROM hospital_locations
        WHERE is_primary = true AND latitude IS NOT NULL AND longitude IS NOT NULL
    """)
    print(f"Hospitals with coordinates: {cur.fetchone()[0]}")

    cur.close()
    conn.close()

if __name__ == "__main__":
    main()
