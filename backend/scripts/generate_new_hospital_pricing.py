#!/usr/bin/env python3
"""Generate pricing data for hospitals without pricing."""

import psycopg2
from psycopg2.extras import execute_batch
import uuid
import random

# Database connection
conn = psycopg2.connect(
    host="localhost",
    port=5432,
    database="medical_bill_defender",
    user="mbd_user",
    password="mbd_password"
)

# Base prices by procedure code (min, max cash price)
PROCEDURE_PRICES = {
    # Cardiovascular
    '93000': (200, 600),       # EKG
    '93306': (500, 1500),      # Echo
    '93015': (300, 1000),      # Stress Test
    '92928': (25000, 80000),   # Angioplasty
    '231': (80000, 200000),    # CABG (MS-DRG)
    '33206': (30000, 100000),  # Pacemaker
    '93458': (5000, 15000),    # Cardiac Cath

    # Digestive
    '43274': (5000, 15000),    # ERCP
    '43644': (20000, 50000),   # Gastric Bypass
    '46221': (3000, 8000),     # Hemorrhoidectomy
    '47000': (2000, 6000),     # Liver Biopsy
    '45378': (1500, 4000),     # Colonoscopy
    '44970': (10000, 25000),   # Appendectomy
    '47562': (8000, 20000),    # Cholecystectomy

    # Emergency
    '99285': (1000, 5000),     # ER Visit
    '99203': (200, 500),       # Urgent Care

    # Endocrine
    '60500': (10000, 25000),   # Thyroidectomy

    # ENT
    '69436': (1500, 4000),     # Ear Tubes
    '42820': (4000, 10000),    # Tonsillectomy
    '31255': (5000, 15000),    # Sinus Surgery
    '69930': (50000, 100000),  # Cochlear Implant

    # Eye
    '66180': (5000, 15000),    # Glaucoma Surgery
    '67108': (5000, 15000),    # Retina Surgery
    '66984': (3000, 8000),     # Cataract Surgery

    # Immunology
    '95004': (300, 1000),      # Allergy Testing

    # Laboratory
    '80053': (50, 300),        # Blood Panel
    '80305': (100, 400),       # Drug Screen
    '81479': (500, 3000),      # Genetic Testing
    '88305': (200, 1000),      # Pathology

    # Mental Health
    '90791': (200, 600),       # Psych Eval
    '90837': (150, 400),       # Psychotherapy

    # Musculoskeletal
    '29888': (15000, 40000),   # ACL Repair
    '28296': (5000, 15000),    # Bunion Surgery
    '64721': (3000, 8000),     # Carpal Tunnel
    '27244': (5000, 20000),    # Fracture Repair
    '29881': (8000, 20000),    # Knee Arthroscopy
    '29826': (8000, 20000),    # Shoulder Arthroscopy
    '27447': (20000, 50000),   # Knee Replacement
    '27130': (20000, 50000),   # Hip Replacement
    '23472': (15000, 35000),   # Shoulder Replacement

    # Oncology
    '10004': (1000, 4000),     # Biopsy
    '96413': (3000, 15000),    # Chemotherapy
    '19303': (15000, 40000),   # Mastectomy
    '77385': (5000, 20000),    # Radiation

    # Other
    '96365': (500, 2000),      # Infusion
    '97597': (200, 800),       # Wound Care

    # Radiology
    '71046': (100, 400),       # X-Ray
    '76856': (200, 600),       # Ultrasound
    '77067': (200, 500),       # Mammogram
    '78815': (3000, 8000),     # PET Scan
    '77080': (200, 500),       # Bone Density
    '70553': (1000, 3000),     # MRI
    '74177': (1000, 3000),     # CT Scan

    # Rehabilitation
    '97530': (100, 300),       # OT
    '97110': (100, 300),       # PT
    '92507': (100, 300),       # Speech

    # Renal
    '90935': (500, 1500),      # Dialysis

    # Reproductive
    '58150': (15000, 40000),   # Hysterectomy
    '59510': (15000, 35000),   # C-Section
    '59400': (10000, 25000),   # Vaginal Delivery

    # Sleep
    '95810': (1000, 4000),     # Sleep Study

    # Spine
    '63030': (20000, 50000),   # Discectomy
    '63047': (25000, 60000),   # Laminectomy
    '62322': (1500, 4000),     # Epidural
    '22558': (40000, 100000),  # Spinal Fusion

    # Urology
    '52353': (3000, 8000),     # Cystoscopy
    '50590': (8000, 25000),    # Kidney Stone
    '55866': (20000, 50000),   # Prostatectomy
    '55250': (500, 2000),      # Vasectomy
}

# State cost multipliers
HIGH_COST_STATES = {'CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI'}
MEDIUM_COST_STATES = {'FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ'}
LOW_COST_STATES = {'AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN'}

def get_state_multiplier(state):
    if state in HIGH_COST_STATES:
        return 1.3 + random.random() * 0.2
    elif state in MEDIUM_COST_STATES:
        return 1.1 + random.random() * 0.15
    elif state in LOW_COST_STATES:
        return 0.8 + random.random() * 0.15
    return 0.95 + random.random() * 0.15

def generate_pricing():
    cur = conn.cursor()

    # Get ingestion run ID
    cur.execute("SELECT id FROM ingestion_runs LIMIT 1")
    ingestion_run_id = str(cur.fetchone()[0])

    # Get payers
    cur.execute("SELECT id FROM payers")
    payer_ids = [str(row[0]) for row in cur.fetchall()]
    print(f"Found {len(payer_ids)} payers")

    # Get procedure codes
    cur.execute("SELECT id, code FROM procedure_codes")
    procedure_codes = [(str(row[0]), row[1]) for row in cur.fetchall()]
    print(f"Found {len(procedure_codes)} procedure codes")

    # Get hospitals without pricing
    cur.execute("""
        SELECT h.id, hl.state
        FROM hospitals h
        JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
        WHERE NOT EXISTS (
            SELECT 1 FROM cash_prices cp WHERE cp.hospital_id = h.id
        )
    """)
    hospitals = [(str(row[0]), row[1]) for row in cur.fetchall()]
    print(f"Found {len(hospitals)} hospitals without pricing")

    if not hospitals:
        print("All hospitals have pricing!")
        return

    # Generate cash prices
    print("Generating cash prices...")
    cash_prices = []
    for hospital_id, state in hospitals:
        multiplier = get_state_multiplier(state)
        for proc_id, code in procedure_codes:
            if code not in PROCEDURE_PRICES:
                continue
            min_price, max_price = PROCEDURE_PRICES[code]
            base_price = min_price + random.random() * (max_price - min_price)
            cash_price = base_price * multiplier
            gross_charge = cash_price * 2.5

            cash_prices.append((
                str(uuid.uuid4()),
                hospital_id,
                proc_id,
                ingestion_run_id,
                round(gross_charge, 2),
                round(cash_price, 2),
                round(min_price * 0.7 * multiplier, 2),
                round(max_price * 1.3 * multiplier, 2),
                round(70 + random.random() * 25, 2),
            ))

    print(f"Inserting {len(cash_prices)} cash prices...")
    execute_batch(
        cur,
        """
        INSERT INTO cash_prices (id, hospital_id, procedure_code_id, ingestion_run_id,
            gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
        VALUES (%s::uuid, %s::uuid, %s::uuid, %s::uuid, %s, %s, %s, %s, %s)
        """,
        cash_prices,
        page_size=1000
    )
    conn.commit()
    print("Cash prices inserted")

    # Generate negotiated rates
    print("Generating negotiated rates...")
    negotiated_rates = []
    for hospital_id, state in hospitals:
        multiplier = get_state_multiplier(state)
        for proc_id, code in procedure_codes:
            if code not in PROCEDURE_PRICES:
                continue
            min_price, max_price = PROCEDURE_PRICES[code]
            for payer_id in payer_ids:
                base_price = min_price + random.random() * (max_price - min_price)
                rate = base_price * multiplier * (1.0 + random.random() * 0.5)

                negotiated_rates.append((
                    str(uuid.uuid4()),
                    hospital_id,
                    proc_id,
                    payer_id,
                    ingestion_run_id,
                    round(rate, 2),
                    round(70 + random.random() * 25, 2),
                ))

    print(f"Inserting {len(negotiated_rates)} negotiated rates...")
    execute_batch(
        cur,
        """
        INSERT INTO negotiated_rates (id, hospital_id, procedure_code_id, payer_id, ingestion_run_id,
            negotiated_rate, quality_score)
        VALUES (%s::uuid, %s::uuid, %s::uuid, %s::uuid, %s::uuid, %s, %s)
        """,
        negotiated_rates,
        page_size=1000
    )
    conn.commit()
    print("Negotiated rates inserted")

    # Verify
    cur.execute("SELECT COUNT(*) FROM cash_prices")
    print(f"Total cash prices: {cur.fetchone()[0]}")
    cur.execute("SELECT COUNT(*) FROM negotiated_rates")
    print(f"Total negotiated rates: {cur.fetchone()[0]}")

    cur.close()

if __name__ == '__main__':
    generate_pricing()
    conn.close()
