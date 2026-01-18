#!/usr/bin/env python3
"""Generate pricing data for new procedures."""

import os
import sys
import random

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Base prices by procedure code (min, max cash price)
PROCEDURE_PRICES = {
    # Cardiovascular
    '93000': (200, 600),       # EKG
    '93306': (500, 1500),      # Echo
    '93015': (300, 1000),      # Stress Test
    '92928': (25000, 80000),   # Angioplasty
    '231': (80000, 200000),    # CABG (MS-DRG)
    '33206': (30000, 100000),  # Pacemaker

    # Digestive
    '43274': (5000, 15000),    # ERCP
    '43644': (20000, 50000),   # Gastric Bypass
    '46221': (3000, 8000),     # Hemorrhoidectomy
    '47000': (2000, 6000),     # Liver Biopsy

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

    # Rehabilitation
    '97530': (100, 300),       # OT
    '97110': (100, 300),       # PT
    '92507': (100, 300),       # Speech

    # Renal
    '90935': (500, 1500),      # Dialysis

    # Reproductive
    '58150': (15000, 40000),   # Hysterectomy

    # Sleep
    '95810': (1000, 4000),     # Sleep Study

    # Spine
    '63030': (20000, 50000),   # Discectomy
    '63047': (25000, 60000),   # Laminectomy
    '62322': (1500, 4000),     # Epidural

    # Urology
    '52353': (3000, 8000),     # Cystoscopy
    '50590': (8000, 25000),    # Kidney Stone
    '55866': (20000, 50000),   # Prostatectomy
    '55250': (500, 2000),      # Vasectomy
}

# State cost multipliers
STATE_MULTIPLIERS = {
    'CA': 1.4, 'NY': 1.4, 'MA': 1.35, 'CT': 1.3, 'NJ': 1.3,
    'MD': 1.25, 'DC': 1.3, 'AK': 1.35, 'HI': 1.3,
    'FL': 1.15, 'TX': 1.1, 'WA': 1.2, 'CO': 1.15,
    'IL': 1.15, 'VA': 1.15, 'PA': 1.1, 'AZ': 1.1,
    'GA': 1.0, 'NC': 1.0, 'OH': 0.95, 'MI': 0.95,
    'IN': 0.9, 'MO': 0.9, 'WI': 0.95, 'MN': 1.0,
    'AL': 0.85, 'MS': 0.8, 'AR': 0.85, 'WV': 0.85,
    'KY': 0.85, 'OK': 0.85, 'NM': 0.9, 'LA': 0.9, 'TN': 0.9
}

def get_state_multiplier(state):
    return STATE_MULTIPLIERS.get(state, 1.0)

def generate_sql():
    """Generate SQL for pricing data."""
    ingestion_run_id = '349a9a88-1cd7-488c-9321-6b7739ee5b6e'

    sql_parts = []

    # Generate cash prices for each procedure
    for code, (min_price, max_price) in PROCEDURE_PRICES.items():
        sql_parts.append(f"""
INSERT INTO cash_prices (hospital_id, procedure_code_id, ingestion_run_id,
    gross_charge, discounted_cash_price, minimum_price, maximum_price, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    '{ingestion_run_id}'::uuid as ingestion_run_id,
    ROUND((({min_price} + random() * ({max_price} - {min_price})) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * 2.5)::numeric, 2) as gross_charge,
    ROUND((({min_price} + random() * ({max_price} - {min_price})) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END)::numeric, 2) as discounted_cash_price,
    ROUND((({min_price} * 0.7) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8
            ELSE 0.95
        END)::numeric, 2) as minimum_price,
    ROUND((({max_price} * 1.3) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.5
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.25
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 1.0
            ELSE 1.1
        END)::numeric, 2) as maximum_price,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
WHERE pc.code = '{code}'
  AND NOT EXISTS (
    SELECT 1 FROM cash_prices cp
    WHERE cp.hospital_id = h.id AND cp.procedure_code_id = pc.id
  );
""")

    # Generate negotiated rates for each procedure
    for code, (min_price, max_price) in PROCEDURE_PRICES.items():
        sql_parts.append(f"""
INSERT INTO negotiated_rates (hospital_id, procedure_code_id, payer_id, ingestion_run_id,
    negotiated_rate, quality_score)
SELECT
    h.id as hospital_id,
    pc.id as procedure_code_id,
    p.id as payer_id,
    '{ingestion_run_id}'::uuid as ingestion_run_id,
    ROUND((({min_price} + random() * ({max_price} - {min_price})) *
        CASE
            WHEN hl.state IN ('CA', 'NY', 'MA', 'CT', 'NJ', 'MD', 'DC', 'AK', 'HI') THEN 1.3 + random() * 0.2
            WHEN hl.state IN ('FL', 'TX', 'WA', 'CO', 'IL', 'VA', 'PA', 'AZ') THEN 1.1 + random() * 0.15
            WHEN hl.state IN ('AL', 'MS', 'AR', 'WV', 'KY', 'OK', 'LA', 'TN') THEN 0.8 + random() * 0.15
            ELSE 0.95 + random() * 0.15
        END * (1.0 + random() * 0.5))::numeric, 2) as negotiated_rate,
    ROUND((70 + random() * 25)::numeric, 2) as quality_score
FROM hospitals h
JOIN hospital_locations hl ON hl.hospital_id = h.id AND hl.is_primary = true
CROSS JOIN procedure_codes pc
CROSS JOIN payers p
WHERE pc.code = '{code}'
  AND NOT EXISTS (
    SELECT 1 FROM negotiated_rates nr
    WHERE nr.hospital_id = h.id AND nr.procedure_code_id = pc.id AND nr.payer_id = p.id
  );
""")

    return '\n'.join(sql_parts)

if __name__ == '__main__':
    sql = generate_sql()
    print(sql)
