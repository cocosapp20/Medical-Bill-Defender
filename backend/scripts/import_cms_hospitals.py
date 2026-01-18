#!/usr/bin/env python3
"""Import missing hospitals from CMS data."""

import json
import psycopg2
from psycopg2.extras import execute_values
import uuid

# Database connection
conn = psycopg2.connect(
    host="localhost",
    port=5432,
    database="medical_bill_defender",
    user="mbd_user",
    password="mbd_password"
)

# Hospital type mapping
OWNERSHIP_TO_TYPE = {
    "Government - Federal": "government",
    "Government - Hospital District or Authority": "government",
    "Government - Local": "government",
    "Government - State": "government",
    "Proprietary": "private",
    "Voluntary non-profit - Church": "nonprofit",
    "Voluntary non-profit - Other": "nonprofit",
    "Voluntary non-profit - Private": "nonprofit",
    "Tribal": "government",
    "Physician": "private",
}

def get_existing_ccns(cur):
    """Get set of existing CCN values."""
    cur.execute("SELECT cms_ccn FROM hospitals WHERE cms_ccn IS NOT NULL")
    return {row[0] for row in cur.fetchall()}

def import_hospitals():
    """Import missing hospitals from CMS data."""
    # Load CMS data
    with open('/Users/coltsapp/medical-bill-defender/data/cms_hospitals.json') as f:
        cms_hospitals = json.load(f)

    print(f"Loaded {len(cms_hospitals)} hospitals from CMS")

    cur = conn.cursor()

    # Get existing CCNs
    existing_ccns = get_existing_ccns(cur)
    print(f"Found {len(existing_ccns)} existing hospitals in database")

    # Find missing hospitals
    missing = []
    for h in cms_hospitals:
        ccn = h.get('facility_id', '').strip()
        if ccn and ccn not in existing_ccns:
            missing.append(h)

    print(f"Found {len(missing)} missing hospitals to import")

    if not missing:
        print("No new hospitals to import!")
        return

    # Get the ingestion run ID
    cur.execute("SELECT id FROM ingestion_runs LIMIT 1")
    ingestion_run_id = cur.fetchone()[0]

    # Prepare hospital data
    hospitals_to_insert = []
    locations_to_insert = []

    for h in missing:
        hospital_id = str(uuid.uuid4())
        ccn = h.get('facility_id', '').strip()
        name = h.get('facility_name', '').strip()
        ownership = h.get('hospital_ownership', '')
        facility_type = OWNERSHIP_TO_TYPE.get(ownership, 'private')
        hospital_type = h.get('hospital_type', '')

        # Skip if no name
        if not name:
            continue

        hospitals_to_insert.append((
            hospital_id,
            name,
            ccn,
            facility_type,
        ))

        # Location data
        address = h.get('address', '').strip()
        city = h.get('citytown', '').strip()
        state = h.get('state', '').strip()
        zip_code = h.get('zip_code', '').strip()

        if city and state and zip_code:
            locations_to_insert.append((
                str(uuid.uuid4()),
                hospital_id,
                address,
                city,
                state,
                zip_code[:10],  # Truncate zip if needed
                True,  # is_primary
            ))

    print(f"Prepared {len(hospitals_to_insert)} hospitals and {len(locations_to_insert)} locations")

    # Insert hospitals
    if hospitals_to_insert:
        execute_values(
            cur,
            """
            INSERT INTO hospitals (id, name, cms_ccn, facility_type)
            VALUES %s
            """,
            hospitals_to_insert,
            template="(%s::uuid, %s, %s, %s)"
        )
        print(f"Inserted hospitals")

    # Insert locations
    if locations_to_insert:
        execute_values(
            cur,
            """
            INSERT INTO hospital_locations (id, hospital_id, address_line1, city, state, zip_code, is_primary)
            VALUES %s
            ON CONFLICT DO NOTHING
            """,
            locations_to_insert,
            template="(%s::uuid, %s::uuid, %s, %s, %s, %s, %s)"
        )
        print(f"Inserted locations")

    conn.commit()

    # Verify
    cur.execute("SELECT COUNT(*) FROM hospitals")
    total = cur.fetchone()[0]
    print(f"Total hospitals in database: {total}")

    cur.close()

if __name__ == '__main__':
    import_hospitals()
    conn.close()
