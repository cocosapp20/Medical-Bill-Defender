#!/usr/bin/env python3
"""
Seed pricing data for common procedures across hospitals.

This script adds realistic cash prices and negotiated rates for common procedures
to make the search functionality useful for demos and testing.
"""

import random
import sys
from decimal import Decimal
from pathlib import Path

# Add parent directory to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker
from app.config import get_settings
from app.db.models import (
    Hospital, HospitalLocation, CashPrice, NegotiatedRate,
    ProcedureCode, ProcedureFamily, Payer, IngestionRun
)

settings = get_settings()
engine = create_engine(settings.database_url)
Session = sessionmaker(bind=engine)

# Common procedures with typical price ranges
COMMON_PROCEDURES = [
    {
        "code": "27447",
        "code_type": "CPT",
        "description": "Total Knee Replacement",
        "family_name": "Knee Replacement (Total)",
        "cash_range": (15000, 35000),
        "negotiated_range": (20000, 50000),
    },
    {
        "code": "29881",
        "code_type": "CPT",
        "description": "Knee Arthroscopy with Meniscectomy",
        "family_name": "Knee Arthroscopy",
        "cash_range": (5000, 12000),
        "negotiated_range": (7000, 18000),
    },
    {
        "code": "73721",
        "code_type": "CPT",
        "description": "MRI of Knee without Contrast",
        "family_name": "Knee MRI",
        "cash_range": (400, 1500),
        "negotiated_range": (600, 2500),
    },
    {
        "code": "45378",
        "code_type": "CPT",
        "description": "Colonoscopy, Diagnostic",
        "family_name": "Colonoscopy",
        "cash_range": (1500, 4000),
        "negotiated_range": (2000, 6000),
    },
    {
        "code": "43239",
        "code_type": "CPT",
        "description": "Upper GI Endoscopy with Biopsy",
        "family_name": "Upper Endoscopy",
        "cash_range": (1200, 3500),
        "negotiated_range": (1800, 5000),
    },
    {
        "code": "70553",
        "code_type": "CPT",
        "description": "MRI Brain with and without Contrast",
        "family_name": "Brain MRI",
        "cash_range": (800, 2500),
        "negotiated_range": (1200, 4000),
    },
    {
        "code": "74177",
        "code_type": "CPT",
        "description": "CT Abdomen and Pelvis with Contrast",
        "family_name": "CT Scan (Abdomen)",
        "cash_range": (500, 1800),
        "negotiated_range": (800, 3000),
    },
    {
        "code": "71046",
        "code_type": "CPT",
        "description": "Chest X-Ray, 2 Views",
        "family_name": "Chest X-Ray",
        "cash_range": (50, 250),
        "negotiated_range": (80, 400),
    },
    {
        "code": "93000",
        "code_type": "CPT",
        "description": "Electrocardiogram (EKG/ECG)",
        "family_name": "EKG",
        "cash_range": (50, 200),
        "negotiated_range": (75, 350),
    },
    {
        "code": "93306",
        "code_type": "CPT",
        "description": "Echocardiogram with Doppler",
        "family_name": "Echocardiogram",
        "cash_range": (400, 1200),
        "negotiated_range": (600, 2000),
    },
    {
        "code": "59400",
        "code_type": "CPT",
        "description": "Vaginal Delivery (Global)",
        "family_name": "Vaginal Delivery",
        "cash_range": (5000, 15000),
        "negotiated_range": (8000, 25000),
    },
    {
        "code": "59510",
        "code_type": "CPT",
        "description": "Cesarean Section (Global)",
        "family_name": "C-Section",
        "cash_range": (8000, 25000),
        "negotiated_range": (12000, 40000),
    },
    {
        "code": "99213",
        "code_type": "CPT",
        "description": "Office Visit, Established Patient (Level 3)",
        "family_name": "Office Visit",
        "cash_range": (75, 200),
        "negotiated_range": (100, 300),
    },
    {
        "code": "99283",
        "code_type": "CPT",
        "description": "Emergency Department Visit (Level 3)",
        "family_name": "ER Visit",
        "cash_range": (300, 800),
        "negotiated_range": (500, 1500),
    },
    {
        "code": "36415",
        "code_type": "CPT",
        "description": "Blood Draw (Venipuncture)",
        "family_name": "Blood Draw",
        "cash_range": (10, 50),
        "negotiated_range": (15, 75),
    },
]


def get_or_create_procedure(session, proc_data):
    """Get or create procedure code and family."""
    # First, try to find existing family by name
    family = session.query(ProcedureFamily).filter_by(
        name=proc_data["family_name"]
    ).first()

    # Check if procedure code exists and is linked to this family
    proc = session.query(ProcedureCode).filter_by(
        code=proc_data["code"],
        code_type=proc_data["code_type"]
    ).first()

    if proc:
        # If proc exists but not linked to family, link it
        if family and proc.family_id != family.id:
            proc.family_id = family.id
            proc.is_primary_for_family = True
            session.flush()
        elif not proc.is_primary_for_family:
            proc.is_primary_for_family = True
            session.flush()
        return proc

    # Create family if it doesn't exist
    if not family:
        family = ProcedureFamily(
            name=proc_data["family_name"],
            description=proc_data["description"],
        )
        session.add(family)
        session.flush()

    # Create procedure code with is_primary_for_family=True
    proc = ProcedureCode(
        code=proc_data["code"],
        code_type=proc_data["code_type"],
        description=proc_data["description"],
        family_id=family.id,
        is_primary_for_family=True,
    )
    session.add(proc)
    session.flush()

    return proc


def seed_pricing_for_hospital(session, hospital, proc, proc_data, payers, ingestion_run_id):
    """Add cash price and negotiated rates for a hospital/procedure combo."""
    # Check if already exists
    existing = session.query(CashPrice).filter_by(
        hospital_id=hospital.id,
        procedure_code_id=proc.id
    ).first()

    if existing:
        return False

    # Generate random cash price
    cash_min, cash_max = proc_data["cash_range"]
    cash_price = round(random.uniform(cash_min, cash_max), 2)

    # Add cash price
    cash = CashPrice(
        hospital_id=hospital.id,
        procedure_code_id=proc.id,
        ingestion_run_id=ingestion_run_id,
        gross_charge=Decimal(str(cash_price * 1.5)),  # Gross is typically higher
        discounted_cash_price=Decimal(str(cash_price)),
        minimum_price=Decimal(str(cash_price * 0.8)),
        maximum_price=Decimal(str(cash_price * 1.2)),
    )
    session.add(cash)

    # Add negotiated rates for each payer
    neg_min, neg_max = proc_data["negotiated_range"]
    for payer in payers:
        # Different payers get different rates
        payer_factor = random.uniform(0.9, 1.1)
        neg_rate = round(random.uniform(neg_min, neg_max) * payer_factor, 2)

        rate = NegotiatedRate(
            hospital_id=hospital.id,
            payer_id=payer.id,
            procedure_code_id=proc.id,
            ingestion_run_id=ingestion_run_id,
            negotiated_rate=Decimal(str(neg_rate)),
            billing_class="facility",
            plan_name=f"{payer.display_name or payer.canonical_name} PPO",
        )
        session.add(rate)

    return True


def main():
    """Seed pricing data."""
    session = Session()

    try:
        # Get ALL hospitals with location data
        hospitals = (
            session.query(Hospital)
            .join(HospitalLocation, Hospital.id == HospitalLocation.hospital_id)
            .filter(
                HospitalLocation.is_primary == True,
                HospitalLocation.latitude.isnot(None),
                HospitalLocation.longitude.isnot(None),
            )
            .all()  # Seed ALL hospitals
        )

        print(f"Found {len(hospitals)} hospitals with location data")

        # Get payers with existing rates
        payers = session.query(Payer).filter(
            Payer.canonical_name.in_([
                'Blue Cross Blue Shield', 'UnitedHealthcare', 'Aetna',
                'Cigna', 'Medicare', 'Humana'
            ])
        ).all()

        if not payers:
            print("No payers found, creating default payers...")
            default_payers = [
                ("Blue Cross Blue Shield", "BCBS"),
                ("UnitedHealthcare", "UHC"),
                ("Aetna", "Aetna"),
                ("Cigna", "Cigna"),
                ("Medicare", "Medicare"),
            ]
            for name, display in default_payers:
                payer = Payer(canonical_name=name, display_name=display)
                session.add(payer)
            session.flush()
            payers = session.query(Payer).all()

        print(f"Using {len(payers)} payers")

        # Create an ingestion run for the seed data
        ingestion_run = IngestionRun(
            hospital_id=hospitals[0].id,
            status="success",
            source_url="seed_script",
            source_file_name="seed_pricing_data.py",
            records_processed=0,
            records_inserted=0,
        )
        session.add(ingestion_run)
        session.flush()
        print(f"Created ingestion run: {ingestion_run.id}")

        # Seed pricing for each procedure
        total_added = 0
        for proc_data in COMMON_PROCEDURES:
            proc = get_or_create_procedure(session, proc_data)
            print(f"\nSeeding {proc_data['family_name']} ({proc_data['code']})...")

            added = 0
            for hospital in hospitals:
                if seed_pricing_for_hospital(session, hospital, proc, proc_data, payers, ingestion_run.id):
                    added += 1

            print(f"  Added pricing for {added} hospitals")
            total_added += added

        session.commit()
        print(f"\nTotal: Added {total_added} cash prices and negotiated rates")

    except Exception as e:
        session.rollback()
        print(f"Error: {e}")
        raise
    finally:
        session.close()


if __name__ == "__main__":
    main()
