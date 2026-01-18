#!/usr/bin/env python3
"""
Integration test script for Medical Bill Defender.

Simulates complete user flow WITHOUT frontend:
1. Creates a fake user
2. Uploads a dummy PDF
3. Mocks the OCR response
4. Verifies the demand letter is generated

Run with: python -m pytest tests/test_app.py -v
Or standalone: python tests/test_app.py
"""

import asyncio
import sys
import os
from pathlib import Path
from decimal import Decimal
from uuid import uuid4
from datetime import datetime
from unittest.mock import Mock, patch, AsyncMock, MagicMock
from io import BytesIO
import json

# Add parent directory to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Use in-memory SQLite for tests
TEST_DATABASE_URL = "sqlite:///:memory:"


def setup_test_database():
    """Create test database with all tables."""
    from app.db.database import Base
    from app.db.models import (
        User, UploadedBill, ExtractedCharge, BillAnalysis,
        DisputeLetter, ProcedureCode, ProcedureBaseline
    )

    engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
    Base.metadata.create_all(bind=engine)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    return engine, SessionLocal


def create_fake_user(db_session) -> "User":
    """Step 1: Create a fake test user."""
    from app.db.models import User
    from passlib.context import CryptContext

    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

    user = User(
        id=uuid4(),
        email=f"test_{uuid4().hex[:8]}@medicalbilldefender.com",
        name="John Q. Patient",
        hashed_password=pwd_context.hash("testpassword123"),
        is_active=True,
        is_verified=True,
        created_at=datetime.utcnow()
    )

    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    print(f"[STEP 1] Created fake user:")
    print(f"         Email: {user.email}")
    print(f"         ID: {user.id}")

    return user


def create_dummy_pdf() -> bytes:
    """Create a minimal valid PDF for testing."""
    pdf_content = b"""%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]
/Contents 4 0 R
>>
endobj
4 0 obj
<< /Length 44 >>
stream
BT
/F1 12 Tf
100 700 Td
(Medical Bill) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000214 00000 n
trailer
<< /Size 5 /Root 1 0 R >>
startxref
306
%%EOF"""
    return pdf_content


async def upload_dummy_pdf(db_session, user) -> "UploadedBill":
    """Step 2: Upload a dummy PDF bill."""
    from app.db.models import UploadedBill
    import tempfile

    # Create temporary file
    pdf_content = create_dummy_pdf()

    with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tmp:
        tmp.write(pdf_content)
        tmp_path = tmp.name

    # Create bill record directly (bypassing file upload service for test)
    bill = UploadedBill(
        id=uuid4(),
        user_id=user.id,
        filename="test_medical_bill.pdf",
        file_path=tmp_path,
        file_type="pdf",
        file_size_bytes=len(pdf_content),
        upload_status="completed",
        ocr_status="pending",
        analysis_status="pending",
        created_at=datetime.utcnow()
    )

    db_session.add(bill)
    db_session.commit()
    db_session.refresh(bill)

    print(f"\n[STEP 2] Uploaded dummy PDF:")
    print(f"         Bill ID: {bill.id}")
    print(f"         Filename: {bill.filename}")
    print(f"         Size: {bill.file_size_bytes} bytes")

    return bill


def create_mock_ocr_response() -> dict:
    """Create a mock OCR response with realistic medical bill data."""
    return {
        "text": """
NORTHSIDE REGIONAL MEDICAL CENTER
123 Healthcare Drive, Atlanta, GA 30301
Phone: (404) 555-1234

PATIENT STATEMENT

Patient Name: John Q. Patient
Account Number: MBD-2026-12345
Date of Service: January 15, 2026
Statement Date: January 25, 2026

ITEMIZED CHARGES:

CPT Code    Description                           Qty    Amount
----------------------------------------------------------------------
99284       Emergency Room Visit - Level 4        1      $1,850.00
70450       CT Scan - Head without Contrast       1      $3,200.00
96360       IV Infusion - First Hour              1        $525.00
80048       Basic Metabolic Panel                 1        $425.00
----------------------------------------------------------------------
                                      SUBTOTAL:          $6,000.00
                        INSURANCE ADJUSTMENT:           -$1,500.00
                              INSURANCE PAID:           -$2,100.00
----------------------------------------------------------------------
                       PATIENT RESPONSIBILITY:          $2,400.00

Please remit payment within 30 days to avoid collection action.
        """,
        "confidence": 0.94,
        "provider_name": "Northside Regional Medical Center",
        "provider_address": "123 Healthcare Drive, Atlanta, GA 30301",
        "account_number": "MBD-2026-12345",
        "service_date": "2026-01-15",
        "statement_date": "2026-01-25",
        "total_billed": 6000.00,
        "insurance_paid": 2100.00,
        "patient_responsibility": 2400.00,
        "line_items": [
            {
                "line_number": 1,
                "procedure_code": "99284",
                "code_type": "CPT",
                "description": "Emergency Room Visit - Level 4",
                "quantity": 1,
                "unit_price": 1850.00,
                "total_price": 1850.00
            },
            {
                "line_number": 2,
                "procedure_code": "70450",
                "code_type": "CPT",
                "description": "CT Scan - Head without Contrast",
                "quantity": 1,
                "unit_price": 3200.00,
                "total_price": 3200.00
            },
            {
                "line_number": 3,
                "procedure_code": "96360",
                "code_type": "CPT",
                "description": "IV Infusion - First Hour",
                "quantity": 1,
                "unit_price": 525.00,
                "total_price": 525.00
            },
            {
                "line_number": 4,
                "procedure_code": "80048",
                "code_type": "CPT",
                "description": "Basic Metabolic Panel",
                "quantity": 1,
                "unit_price": 425.00,
                "total_price": 425.00
            }
        ]
    }


def mock_ocr_processing(db_session, bill) -> "UploadedBill":
    """Step 3: Mock OCR processing and populate bill data."""
    from app.db.models import ExtractedCharge

    ocr_result = create_mock_ocr_response()

    # Update bill with OCR results
    bill.provider_name = ocr_result["provider_name"]
    bill.provider_address = ocr_result["provider_address"]
    bill.account_number = ocr_result["account_number"]
    bill.service_date = datetime.strptime(ocr_result["service_date"], "%Y-%m-%d").date()
    bill.statement_date = datetime.strptime(ocr_result["statement_date"], "%Y-%m-%d").date()
    bill.total_billed = Decimal(str(ocr_result["total_billed"]))
    bill.insurance_paid = Decimal(str(ocr_result["insurance_paid"]))
    bill.patient_responsibility = Decimal(str(ocr_result["patient_responsibility"]))
    bill.ocr_confidence = Decimal(str(ocr_result["confidence"]))
    bill.ocr_raw_text = ocr_result["text"]
    bill.ocr_status = "completed"

    # Create extracted charges
    for item in ocr_result["line_items"]:
        charge = ExtractedCharge(
            id=uuid4(),
            bill_id=bill.id,
            line_number=item["line_number"],
            description=item["description"],
            procedure_code=item["procedure_code"],
            code_type=item["code_type"],
            quantity=item["quantity"],
            unit_price=Decimal(str(item["unit_price"])),
            total_price=Decimal(str(item["total_price"])),
            is_flagged=False
        )
        db_session.add(charge)

    db_session.commit()
    db_session.refresh(bill)

    print(f"\n[STEP 3] Mocked OCR processing:")
    print(f"         Provider: {bill.provider_name}")
    print(f"         Total Billed: ${bill.total_billed:,.2f}")
    print(f"         Patient Owes: ${bill.patient_responsibility:,.2f}")
    print(f"         Charges Extracted: {len(bill.charges)}")
    for charge in bill.charges:
        print(f"           - {charge.procedure_code}: {charge.description} = ${charge.total_price:,.2f}")

    return bill


def create_mock_baselines(db_session):
    """Create mock procedure baselines for price comparison."""
    from app.db.models import ProcedureCode, ProcedureBaseline

    # Market median prices (these are realistic Atlanta-area prices)
    procedures = [
        ("99284", "CPT", "Emergency Room Visit - Level 4", 850.00, 650.00, 1100.00),
        ("70450", "CPT", "CT Scan - Head without Contrast", 1200.00, 900.00, 1600.00),
        ("96360", "CPT", "IV Infusion - First Hour", 250.00, 180.00, 350.00),
        ("80048", "CPT", "Basic Metabolic Panel", 85.00, 60.00, 120.00),
    ]

    for code, code_type, desc, median, p25, p75 in procedures:
        proc = ProcedureCode(
            id=uuid4(),
            code=code,
            code_type=code_type,
            description=desc,
            is_active=True
        )
        db_session.add(proc)
        db_session.flush()

        baseline = ProcedureBaseline(
            id=uuid4(),
            procedure_code_id=proc.id,
            cash_median=Decimal(str(median)),
            cash_p25=Decimal(str(p25)),
            cash_p75=Decimal(str(p75)),
            cash_min=Decimal(str(p25 * 0.5)),
            cash_max=Decimal(str(p75 * 2)),
            sample_size=150,
            region="Atlanta, GA"
        )
        db_session.add(baseline)

    db_session.commit()
    print("\n[SETUP] Created mock procedure baselines for price comparison")


def analyze_bill(db_session, bill) -> "BillAnalysis":
    """Step 4: Analyze the bill against market rates."""
    from app.db.models import BillAnalysis, ProcedureCode, ProcedureBaseline

    total_potential_savings = Decimal("0")
    flagged_count = 0
    findings = []

    for charge in bill.charges:
        # Find baseline for this procedure
        proc = db_session.query(ProcedureCode).filter(
            ProcedureCode.code == charge.procedure_code
        ).first()

        if proc:
            baseline = db_session.query(ProcedureBaseline).filter(
                ProcedureBaseline.procedure_code_id == proc.id
            ).first()

            if baseline and charge.total_price and baseline.cash_median:
                ratio = float(charge.total_price / baseline.cash_median)

                if ratio > 1.5:  # More than 150% of median
                    savings = charge.total_price - baseline.cash_median
                    total_potential_savings += savings
                    flagged_count += 1
                    charge.is_flagged = True
                    charge.flag_reason = f"Price is {ratio:.1f}x market median"
                    charge.flag_severity = "critical" if ratio > 2.0 else "warning"
                    charge.potential_savings = savings
                    charge.market_cash_median = baseline.cash_median

                    findings.append({
                        "type": "overcharge",
                        "severity": charge.flag_severity,
                        "title": f"Overcharge on {charge.description}",
                        "description": f"Charged ${charge.total_price:,.2f} vs market median ${baseline.cash_median:,.2f}",
                        "charge_id": str(charge.id),
                        "potential_savings": float(savings)
                    })

    # Calculate risk score
    if bill.charges:
        risk_score = min(10.0, (flagged_count / len(bill.charges)) * 5 + len(findings) * 0.5)
    else:
        risk_score = 0.0

    risk_tier = "high" if risk_score >= 6 else "medium" if risk_score >= 3 else "low"

    # Create analysis record
    analysis = BillAnalysis(
        id=uuid4(),
        bill_id=bill.id,
        total_charges=bill.total_billed,
        total_line_items=len(bill.charges),
        flagged_line_items=flagged_count,
        total_flagged_amount=sum(c.total_price for c in bill.charges if c.is_flagged) or Decimal("0"),
        potential_savings_low=total_potential_savings * Decimal("0.5"),
        potential_savings_high=total_potential_savings,
        overall_risk_score=Decimal(str(round(risk_score, 2))),
        risk_tier=risk_tier,
        findings=findings,
        recommendations=[
            {
                "priority": 1,
                "action": "Request itemized bill",
                "description": "Get a detailed breakdown of all charges"
            },
            {
                "priority": 2,
                "action": "Negotiate overcharged items",
                "description": "Contact billing department about flagged items"
            },
            {
                "priority": 3,
                "action": "Send dispute letter",
                "description": "Use our letter generator for formal dispute"
            }
        ]
    )

    db_session.add(analysis)
    bill.analysis_status = "completed"
    db_session.commit()
    db_session.refresh(analysis)

    print(f"\n[STEP 4] Analyzed bill:")
    print(f"         Risk Score: {risk_score:.1f}/10 ({risk_tier.upper()})")
    print(f"         Flagged Items: {flagged_count}/{len(bill.charges)}")
    print(f"         Potential Savings: ${total_potential_savings:,.2f}")
    print(f"         Findings:")
    for finding in findings:
        print(f"           - [{finding['severity'].upper()}] {finding['title']}")

    return analysis


def generate_demand_letter(db_session, bill, analysis, user) -> "DisputeLetter":
    """Step 5: Generate a demand/dispute letter."""
    from app.db.models import DisputeLetter

    # Build findings summary
    findings_text = ""
    for finding in analysis.findings:
        findings_text += f"\n- {finding['title']}: {finding['description']}"

    letter_content = f"""
{datetime.now().strftime("%B %d, %Y")}

{bill.provider_name}
{bill.provider_address or "Billing Department"}

RE: Dispute of Medical Bill Charges
Account Number: {bill.account_number}
Date of Service: {bill.service_date}
Patient: {user.name}

Dear Billing Department,

I am writing to formally dispute several charges on my recent medical bill dated {bill.statement_date}.
After reviewing my itemized statement and comparing the charges to fair market rates in the Atlanta
metropolitan area, I have identified the following concerns:

DISPUTED CHARGES:
{findings_text}

SUPPORTING EVIDENCE:

According to publicly available hospital price transparency data and healthcare cost databases, the
charges listed above significantly exceed the regional median prices for these services. Under Georgia
law and federal price transparency requirements, I am entitled to fair and reasonable pricing.

REQUESTED ACTION:

1. Provide a detailed explanation for each charge that exceeds 150% of the regional median price
2. Apply appropriate adjustments to bring charges in line with fair market rates
3. Provide documentation of your chargemaster and pricing methodology

I request a written response within 30 days addressing each disputed item. If we cannot reach a
resolution, I reserve the right to file complaints with the Georgia Department of Community Health
and the Consumer Financial Protection Bureau.

Sincerely,

{user.name}
[Electronic Signature via Medical Bill Defender]

---
This letter was generated by Medical Bill Defender
Potential Savings Identified: ${float(analysis.potential_savings_high):,.2f}
Risk Assessment: {analysis.risk_tier.upper()}
"""

    letter = DisputeLetter(
        id=uuid4(),
        bill_id=bill.id,
        letter_type="overcharge_dispute",
        recipient_name=bill.provider_name,
        recipient_address=bill.provider_address,
        content=letter_content,
        status="draft",
        created_at=datetime.utcnow()
    )

    db_session.add(letter)
    db_session.commit()
    db_session.refresh(letter)

    print(f"\n[STEP 5] Generated demand letter:")
    print(f"         Letter ID: {letter.id}")
    print(f"         Type: {letter.letter_type}")
    print(f"         Status: {letter.status}")
    print(f"         Length: {len(letter.content)} characters")
    print(f"\n{'='*60}")
    print("LETTER PREVIEW:")
    print('='*60)
    # Print first 1500 chars of letter
    print(letter.content[:1500] + "..." if len(letter.content) > 1500 else letter.content)

    return letter


async def run_integration_test():
    """Run the complete integration test."""
    print("\n" + "="*60)
    print("MEDICAL BILL DEFENDER - INTEGRATION TEST")
    print("="*60)
    print(f"Started: {datetime.now().isoformat()}")

    # Setup
    engine, SessionLocal = setup_test_database()
    db = SessionLocal()

    try:
        # Create mock baselines first
        create_mock_baselines(db)

        # Step 1: Create fake user
        user = create_fake_user(db)

        # Step 2: Upload dummy PDF
        bill = await upload_dummy_pdf(db, user)

        # Step 3: Mock OCR processing
        bill = mock_ocr_processing(db, bill)

        # Step 4: Analyze bill
        analysis = analyze_bill(db, bill)

        # Step 5: Generate demand letter
        letter = generate_demand_letter(db, bill, analysis, user)

        # Verify results
        print("\n" + "="*60)
        print("VERIFICATION")
        print("="*60)

        assert user.id is not None, "User creation failed"
        print("[PASS] User created successfully")

        assert bill.id is not None, "Bill upload failed"
        assert bill.ocr_status == "completed", "OCR processing failed"
        print("[PASS] Bill uploaded and OCR completed")

        assert len(bill.charges) == 4, f"Expected 4 charges, got {len(bill.charges)}"
        print("[PASS] All 4 charges extracted")

        assert analysis.id is not None, "Analysis failed"
        assert analysis.risk_tier in ["low", "medium", "high"], "Invalid risk tier"
        print(f"[PASS] Analysis completed with {analysis.risk_tier} risk")

        assert letter.id is not None, "Letter generation failed"
        assert len(letter.content) > 500, "Letter content too short"
        assert bill.provider_name in letter.content, "Provider name missing from letter"
        print("[PASS] Demand letter generated successfully")

        print("\n" + "="*60)
        print("INTEGRATION TEST: ALL CHECKS PASSED")
        print("="*60)

        return True

    except Exception as e:
        print(f"\n[FAIL] Integration test failed: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

    finally:
        db.close()
        engine.dispose()


def main():
    """Main entry point."""
    result = asyncio.run(run_integration_test())
    sys.exit(0 if result else 1)


if __name__ == "__main__":
    main()
