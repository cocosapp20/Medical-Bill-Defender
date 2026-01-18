"""Dispute letter generator for medical bill disputes."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

import structlog
from sqlalchemy.orm import Session

from app.db.models import UploadedBill, ExtractedCharge, BillAnalysis, DisputeLetter

logger = structlog.get_logger()


class DisputeLetterGenerator:
    """Service for generating dispute and appeal letters."""

    def __init__(self, db: Session):
        self.db = db

    def generate_letter(
        self,
        bill_id: UUID,
        letter_type: str,
        additional_context: Optional[dict] = None,
    ) -> DisputeLetter:
        """
        Generate a dispute letter for a bill.

        Args:
            bill_id: The bill ID
            letter_type: Type of letter (overcharge, billing_error, insurance_appeal, gfe_dispute)
            additional_context: Additional context for the letter

        Returns:
            DisputeLetter record with generated content
        """
        bill = (
            self.db.query(UploadedBill)
            .filter(UploadedBill.id == bill_id)
            .first()
        )
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        # Get flagged charges
        flagged_charges = [c for c in bill.charges if c.is_flagged]

        # Generate letter based on type
        if letter_type == "overcharge":
            title, content = self._generate_overcharge_letter(bill, flagged_charges, additional_context)
        elif letter_type == "billing_error":
            title, content = self._generate_billing_error_letter(bill, additional_context)
        elif letter_type == "insurance_appeal":
            title, content = self._generate_insurance_appeal_letter(bill, additional_context)
        elif letter_type == "gfe_dispute":
            title, content = self._generate_gfe_dispute_letter(bill, additional_context)
        else:
            raise ValueError(f"Unknown letter type: {letter_type}")

        # Create letter record
        letter = DisputeLetter(
            bill_id=bill.id,
            letter_type=letter_type,
            title=title,
            content=content,
        )
        self.db.add(letter)
        self.db.commit()
        self.db.refresh(letter)

        logger.info(
            "Dispute letter generated",
            bill_id=str(bill_id),
            letter_type=letter_type,
            letter_id=str(letter.id),
        )

        return letter

    def _generate_overcharge_letter(
        self,
        bill: UploadedBill,
        flagged_charges: list[ExtractedCharge],
        context: Optional[dict] = None,
    ) -> tuple[str, str]:
        """Generate an overcharge dispute letter."""
        context = context or {}
        patient_name = context.get("patient_name", "[PATIENT NAME]")
        patient_address = context.get("patient_address", "[PATIENT ADDRESS]")

        today = date.today().strftime("%B %d, %Y")
        provider_name = bill.provider_name or "[PROVIDER NAME]"
        account_number = bill.account_number or "[ACCOUNT NUMBER]"
        service_date = bill.service_date.strftime("%B %d, %Y") if bill.service_date else "[SERVICE DATE]"

        # Calculate totals
        total_billed = bill.total_billed or Decimal("0")
        total_savings = sum(c.potential_savings or Decimal("0") for c in flagged_charges)
        fair_total = total_billed - total_savings

        # Build charge details
        charge_details = ""
        for i, charge in enumerate(flagged_charges, 1):
            market_rate = charge.market_cash_median or Decimal("0")
            your_rate = charge.total_price or Decimal("0")
            savings = charge.potential_savings or Decimal("0")

            charge_details += f"""
{i}. {charge.description or 'Unknown Service'}
   - Code: {charge.procedure_code or 'N/A'} ({charge.code_type or 'Unknown'})
   - Your Charge: ${your_rate:,.2f}
   - Regional Median: ${market_rate:,.2f}
   - Overcharge Amount: ${savings:,.2f}
"""

        title = f"Overcharge Dispute - {provider_name}"

        content = f"""{patient_name}
{patient_address}

{today}

{provider_name}
Billing Department
[PROVIDER ADDRESS]

RE: Dispute of Medical Bill Charges
    Account Number: {account_number}
    Date of Service: {service_date}
    Amount Billed: ${total_billed:,.2f}

To Whom It May Concern:

I am writing to formally dispute several charges on the above-referenced medical bill. After careful review and comparison with regional healthcare pricing data, I have identified charges that significantly exceed fair market rates for the services provided.

DISPUTED CHARGES:
{charge_details}

TOTAL OVERCHARGE AMOUNT: ${total_savings:,.2f}

FAIR MARKET VALUE OF SERVICES: ${fair_total:,.2f}

BASIS FOR DISPUTE:

1. Price Transparency: Under the Hospital Price Transparency Rule (45 CFR Part 180), hospitals are required to make their standard charges publicly available. The charges on this bill significantly exceed both the cash prices and negotiated rates available for similar services in this region.

2. Reasonable and Customary Rates: The charges listed above exceed what would be considered reasonable and customary for these services based on regional healthcare pricing data.

3. Good Faith Pricing: Healthcare providers have an obligation to charge fair and reasonable prices. The charges in question appear to be significantly inflated compared to market rates.

REQUEST:

I respectfully request that you:

1. Review each of the disputed charges listed above
2. Provide a detailed, itemized bill explaining how each charge was calculated
3. Adjust the charges to reflect fair market rates as indicated above
4. Provide a revised bill reflecting the adjusted amounts

I am prepared to pay ${fair_total:,.2f} for these services, which reflects the fair market value based on regional pricing data.

Please respond to this dispute within 30 days. If I do not receive a satisfactory response, I may file a complaint with the state Attorney General's office, the state insurance commissioner, and/or the Centers for Medicare & Medicaid Services (CMS).

I look forward to resolving this matter promptly.

Sincerely,

{patient_name}

Enclosures:
- Copy of original bill
- Regional pricing comparison data
- [Any additional supporting documentation]

cc: [State Attorney General, if applicable]
    [State Insurance Commissioner, if applicable]
"""

        return title, content

    def _generate_billing_error_letter(
        self,
        bill: UploadedBill,
        context: Optional[dict] = None,
    ) -> tuple[str, str]:
        """Generate a billing error dispute letter."""
        context = context or {}
        patient_name = context.get("patient_name", "[PATIENT NAME]")
        patient_address = context.get("patient_address", "[PATIENT ADDRESS]")
        error_description = context.get("error_description", "[DESCRIBE THE BILLING ERROR]")

        today = date.today().strftime("%B %d, %Y")
        provider_name = bill.provider_name or "[PROVIDER NAME]"
        account_number = bill.account_number or "[ACCOUNT NUMBER]"
        service_date = bill.service_date.strftime("%B %d, %Y") if bill.service_date else "[SERVICE DATE]"
        total_billed = bill.total_billed or Decimal("0")

        title = f"Billing Error Dispute - {provider_name}"

        content = f"""{patient_name}
{patient_address}

{today}

{provider_name}
Billing Department
[PROVIDER ADDRESS]

RE: Billing Error Dispute
    Account Number: {account_number}
    Date of Service: {service_date}
    Amount Billed: ${total_billed:,.2f}

To Whom It May Concern:

I am writing to dispute a billing error on the above-referenced medical bill. Upon review, I have identified the following error(s):

ERROR DESCRIPTION:
{error_description}

REQUEST FOR CORRECTION:

I respectfully request that you:

1. Investigate the billing error described above
2. Provide a detailed explanation of the charges
3. Correct any errors identified
4. Issue a revised bill with the corrected amounts

Under the Fair Debt Collection Practices Act and state consumer protection laws, I have the right to dispute charges that I believe are inaccurate. Please do not report this account to credit bureaus or send it to collections while this dispute is pending.

Please respond to this dispute within 30 days with either:
- Confirmation that the error has been corrected, along with a revised bill
- A detailed explanation of why you believe the original charges are accurate

I look forward to resolving this matter promptly.

Sincerely,

{patient_name}

Enclosures:
- Copy of original bill
- [Any supporting documentation]
"""

        return title, content

    def _generate_insurance_appeal_letter(
        self,
        bill: UploadedBill,
        context: Optional[dict] = None,
    ) -> tuple[str, str]:
        """Generate an insurance appeal letter."""
        context = context or {}
        patient_name = context.get("patient_name", "[PATIENT NAME]")
        patient_address = context.get("patient_address", "[PATIENT ADDRESS]")
        insurance_company = context.get("insurance_company", "[INSURANCE COMPANY]")
        policy_number = context.get("policy_number", "[POLICY NUMBER]")
        claim_number = context.get("claim_number", "[CLAIM NUMBER]")
        denial_reason = context.get("denial_reason", "[DENIAL REASON]")
        medical_necessity = context.get("medical_necessity", "[EXPLAIN WHY THIS SERVICE WAS MEDICALLY NECESSARY]")

        today = date.today().strftime("%B %d, %Y")
        provider_name = bill.provider_name or "[PROVIDER NAME]"
        service_date = bill.service_date.strftime("%B %d, %Y") if bill.service_date else "[SERVICE DATE]"
        total_billed = bill.total_billed or Decimal("0")

        title = f"Insurance Appeal - {insurance_company}"

        content = f"""{patient_name}
{patient_address}

{today}

{insurance_company}
Appeals Department
[INSURANCE COMPANY ADDRESS]

RE: Appeal of Claim Denial
    Policy Number: {policy_number}
    Claim Number: {claim_number}
    Date of Service: {service_date}
    Provider: {provider_name}
    Amount: ${total_billed:,.2f}

To Whom It May Concern:

I am writing to formally appeal the denial of my insurance claim for the above-referenced medical services.

REASON FOR DENIAL:
{denial_reason}

GROUNDS FOR APPEAL:

This treatment was medically necessary for the following reasons:
{medical_necessity}

SUPPORTING DOCUMENTATION:

I have enclosed the following documents to support this appeal:
- [ ] Copy of the Explanation of Benefits (EOB) showing the denial
- [ ] Copy of the original medical bill
- [ ] Medical records from the treating provider
- [ ] Letter of medical necessity from my physician
- [ ] [Any additional supporting documentation]

REQUEST:

I respectfully request that you:
1. Review this appeal and the supporting documentation
2. Reconsider the denial of this claim
3. Process payment for the covered services

Under [state name] insurance regulations and the Affordable Care Act, I have the right to appeal claim denials. If this internal appeal is denied, I understand I may have the right to an external review by an independent third party.

Please respond to this appeal within the timeframe required by law (typically 30-60 days for non-urgent claims).

Sincerely,

{patient_name}

Enclosures: [List all enclosed documents]

cc: [State Insurance Commissioner, if applicable]
    [Treating Physician]
"""

        return title, content

    def _generate_gfe_dispute_letter(
        self,
        bill: UploadedBill,
        context: Optional[dict] = None,
    ) -> tuple[str, str]:
        """Generate a Good Faith Estimate dispute letter under the No Surprises Act."""
        context = context or {}
        patient_name = context.get("patient_name", "[PATIENT NAME]")
        patient_address = context.get("patient_address", "[PATIENT ADDRESS]")
        gfe_amount = context.get("gfe_amount", "[GFE AMOUNT]")
        gfe_date = context.get("gfe_date", "[DATE OF GFE]")

        today = date.today().strftime("%B %d, %Y")
        provider_name = bill.provider_name or "[PROVIDER NAME]"
        account_number = bill.account_number or "[ACCOUNT NUMBER]"
        service_date = bill.service_date.strftime("%B %d, %Y") if bill.service_date else "[SERVICE DATE]"
        total_billed = bill.total_billed or Decimal("0")

        # Calculate variance
        try:
            gfe_decimal = Decimal(str(gfe_amount).replace("$", "").replace(",", ""))
            variance = total_billed - gfe_decimal
            variance_str = f"${variance:,.2f}"
        except:
            variance_str = "[VARIANCE AMOUNT]"

        title = f"No Surprises Act GFE Dispute - {provider_name}"

        content = f"""{patient_name}
{patient_address}

{today}

{provider_name}
Billing Department
[PROVIDER ADDRESS]

RE: Good Faith Estimate Dispute Under the No Surprises Act
    Account Number: {account_number}
    Date of Service: {service_date}
    Good Faith Estimate Date: {gfe_date}
    Good Faith Estimate Amount: {gfe_amount}
    Actual Bill Amount: ${total_billed:,.2f}
    Variance: {variance_str}

To Whom It May Concern:

I am writing to formally dispute the charges on my medical bill pursuant to the No Surprises Act (Public Law 116-260) and its implementing regulations.

BACKGROUND:

Prior to receiving services on {service_date}, I received a Good Faith Estimate (GFE) dated {gfe_date} indicating that the expected cost of services would be {gfe_amount}. However, the actual bill I received totals ${total_billed:,.2f}, which exceeds the GFE by {variance_str}.

LEGAL BASIS FOR DISPUTE:

Under the No Surprises Act, which went into effect on January 1, 2022:

1. Patients who are uninsured or self-pay have the right to receive a Good Faith Estimate before scheduled services.

2. If the actual charges exceed the Good Faith Estimate by $400 or more, patients have the right to dispute the bill through a patient-provider dispute resolution process.

3. Providers must not bill patients more than the GFE amount unless specific exceptions apply (such as the patient consenting to additional services).

REQUEST:

I hereby request that you:

1. Reduce my bill to match the Good Faith Estimate amount of {gfe_amount}, OR

2. Provide a detailed written explanation of why the charges exceeded the GFE, including documentation of any exceptions that may apply.

If we cannot resolve this dispute directly, I intend to initiate the patient-provider dispute resolution process as provided under the No Surprises Act. Under this process, an independent arbiter will determine the appropriate payment amount.

Please respond within 30 days. If you believe the charges are correct, please provide documentation supporting your position so I can evaluate whether to proceed with formal dispute resolution.

Sincerely,

{patient_name}

Enclosures:
- Copy of the Good Faith Estimate dated {gfe_date}
- Copy of the actual bill
- [Any additional documentation]

For more information about the No Surprises Act:
- CMS No Surprises Act page: cms.gov/nosurprises
- To initiate dispute resolution: cms.gov/nosurprises/consumers
"""

        return title, content

    def get_letter(self, letter_id: UUID) -> Optional[DisputeLetter]:
        """Get a dispute letter by ID."""
        return self.db.query(DisputeLetter).filter(DisputeLetter.id == letter_id).first()

    def get_letters_for_bill(self, bill_id: UUID) -> list[DisputeLetter]:
        """Get all dispute letters for a bill."""
        return (
            self.db.query(DisputeLetter)
            .filter(DisputeLetter.bill_id == bill_id)
            .order_by(DisputeLetter.created_at.desc())
            .all()
        )

    def update_letter_status(
        self,
        letter_id: UUID,
        sent_at: Optional[datetime] = None,
        response_received: Optional[bool] = None,
        response_date: Optional[date] = None,
        response_notes: Optional[str] = None,
        outcome: Optional[str] = None,
    ) -> DisputeLetter:
        """Update the status of a dispute letter."""
        letter = self.get_letter(letter_id)
        if not letter:
            raise ValueError(f"Letter not found: {letter_id}")

        if sent_at is not None:
            letter.sent_at = sent_at
        if response_received is not None:
            letter.response_received = response_received
        if response_date is not None:
            letter.response_date = response_date
        if response_notes is not None:
            letter.response_notes = response_notes
        if outcome is not None:
            letter.outcome = outcome

        self.db.commit()
        self.db.refresh(letter)

        return letter

    def mark_downloaded(self, letter_id: UUID) -> DisputeLetter:
        """Mark a letter as downloaded."""
        letter = self.get_letter(letter_id)
        if not letter:
            raise ValueError(f"Letter not found: {letter_id}")

        letter.downloaded_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(letter)

        return letter
