"""Appeal guidance service for medical bill disputes."""

from dataclasses import dataclass, field
from decimal import Decimal
from typing import Optional
from uuid import UUID

import structlog
from sqlalchemy.orm import Session

from app.db.models import UploadedBill, BillAnalysis

logger = structlog.get_logger()


@dataclass
class GuidanceStep:
    """A single step in the appeal process."""

    step_number: int
    title: str
    description: str
    action_items: list[str] = field(default_factory=list)
    tips: list[str] = field(default_factory=list)
    timeline: Optional[str] = None


@dataclass
class DocumentChecklist:
    """Checklist of documents needed for an appeal."""

    required: list[str] = field(default_factory=list)
    recommended: list[str] = field(default_factory=list)
    optional: list[str] = field(default_factory=list)


@dataclass
class EscalationPath:
    """An escalation option if initial dispute fails."""

    name: str
    description: str
    when_to_use: str
    contact_info: Optional[str] = None
    website: Optional[str] = None


@dataclass
class AppealGuidance:
    """Complete guidance for appealing a medical bill."""

    bill_id: str
    risk_tier: str
    estimated_savings: Decimal
    recommended_approach: str
    steps: list[GuidanceStep] = field(default_factory=list)
    document_checklist: DocumentChecklist = field(default_factory=DocumentChecklist)
    escalation_paths: list[EscalationPath] = field(default_factory=list)
    key_talking_points: list[str] = field(default_factory=list)
    legal_rights: list[str] = field(default_factory=list)


class AppealGuidanceService:
    """Service for generating appeal guidance based on bill analysis."""

    def __init__(self, db: Session):
        self.db = db

    def get_guidance(self, bill_id: UUID) -> AppealGuidance:
        """
        Generate comprehensive appeal guidance for a bill.

        Args:
            bill_id: The bill ID

        Returns:
            AppealGuidance with steps, documents, and escalation paths
        """
        bill = (
            self.db.query(UploadedBill)
            .filter(UploadedBill.id == bill_id)
            .first()
        )
        if not bill:
            raise ValueError(f"Bill not found: {bill_id}")

        analysis = bill.analysis
        risk_tier = analysis.risk_tier if analysis else "low"
        estimated_savings = analysis.potential_savings_high if analysis else Decimal("0")

        # Determine recommended approach based on findings
        recommended_approach = self._determine_approach(bill, analysis)

        # Generate steps based on approach
        steps = self._generate_steps(bill, analysis, recommended_approach)

        # Generate document checklist
        document_checklist = self._generate_document_checklist(bill, analysis)

        # Generate escalation paths
        escalation_paths = self._generate_escalation_paths()

        # Generate key talking points
        talking_points = self._generate_talking_points(bill, analysis)

        # Generate legal rights information
        legal_rights = self._generate_legal_rights()

        return AppealGuidance(
            bill_id=str(bill_id),
            risk_tier=risk_tier,
            estimated_savings=estimated_savings or Decimal("0"),
            recommended_approach=recommended_approach,
            steps=steps,
            document_checklist=document_checklist,
            escalation_paths=escalation_paths,
            key_talking_points=talking_points,
            legal_rights=legal_rights,
        )

    def _determine_approach(
        self, bill: UploadedBill, analysis: Optional[BillAnalysis]
    ) -> str:
        """Determine the recommended dispute approach."""
        if not analysis:
            return "request_itemization"

        # Check findings to determine approach
        findings = analysis.findings or []
        has_overcharges = any(f.get("type") == "overcharge" for f in findings)
        has_duplicates = any(f.get("type") == "duplicate" for f in findings)

        savings = analysis.potential_savings_high or Decimal("0")

        if savings > 1000 and has_overcharges:
            return "formal_dispute"
        elif has_duplicates:
            return "billing_error_dispute"
        elif savings > 200:
            return "negotiate_directly"
        else:
            return "request_itemization"

    def _generate_steps(
        self,
        bill: UploadedBill,
        analysis: Optional[BillAnalysis],
        approach: str,
    ) -> list[GuidanceStep]:
        """Generate step-by-step guidance based on approach."""
        steps = []

        # Step 1: Always start with itemized bill
        steps.append(
            GuidanceStep(
                step_number=1,
                title="Request an Itemized Bill",
                description=(
                    "Before doing anything else, request a fully itemized bill from the provider. "
                    "This is your legal right, and providers must provide it upon request."
                ),
                action_items=[
                    "Call the billing department at the number on your bill",
                    "Ask for a 'fully itemized bill' showing each charge, code, and description",
                    "Request it in writing via email or certified mail for documentation",
                    "Keep a record of when you made the request",
                ],
                tips=[
                    "Use the exact phrase 'itemized bill' - this has legal significance",
                    "If they refuse, cite your rights under the Fair Credit Billing Act",
                    "Document the name of everyone you speak with",
                ],
                timeline="Request immediately; provider should respond within 30 days",
            )
        )

        # Step 2: Review for errors
        steps.append(
            GuidanceStep(
                step_number=2,
                title="Review the Bill Carefully",
                description=(
                    "Once you have the itemized bill, review each charge for accuracy. "
                    "Look for common billing errors like duplicate charges or services not received."
                ),
                action_items=[
                    "Compare each charge to the services you actually received",
                    "Check for duplicate charges (same service billed twice)",
                    "Verify dates of service are correct",
                    "Look up procedure codes to understand what you're being charged for",
                    "Note any charges that seem unreasonably high",
                ],
                tips=[
                    "Keep notes on anything that seems wrong or unclear",
                    "Compare to any estimates you received before treatment",
                    "Check if your insurance should have covered any items",
                ],
            )
        )

        # Step 3: Varies by approach
        if approach == "formal_dispute":
            steps.append(
                GuidanceStep(
                    step_number=3,
                    title="Send a Formal Dispute Letter",
                    description=(
                        "Based on our analysis, you have grounds for a formal dispute. "
                        "Use our dispute letter generator to create a professional letter "
                        "citing specific overcharges with market rate evidence."
                    ),
                    action_items=[
                        "Generate a dispute letter using the button below",
                        "Customize the letter with your specific information",
                        "Send via certified mail with return receipt requested",
                        "Keep copies of everything you send",
                        "Follow up if no response within 30 days",
                    ],
                    tips=[
                        "Certified mail creates a legal record of your dispute",
                        "Be professional and stick to facts",
                        "Include copies of supporting documents, not originals",
                    ],
                    timeline="Send within 30 days of receiving the bill; expect response in 30-60 days",
                )
            )
        elif approach == "negotiate_directly":
            steps.append(
                GuidanceStep(
                    step_number=3,
                    title="Negotiate Directly with the Provider",
                    description=(
                        "For moderate overcharges, a phone call to the billing department "
                        "can often resolve the issue without formal dispute."
                    ),
                    action_items=[
                        "Call the billing department during business hours",
                        "Explain that you've reviewed the charges and have concerns",
                        "Reference specific charges that seem high",
                        "Ask if they can offer a discount or match fair market rates",
                        "Ask about payment plans if needed",
                    ],
                    tips=[
                        "Be polite but firm - you're more likely to get help",
                        "Ask to speak with a supervisor if the first person can't help",
                        "Many hospitals have charity care or financial assistance programs",
                        "Cash pay discounts are often available if you can pay upfront",
                    ],
                    timeline="Make the call as soon as possible; resolution usually within 1-2 weeks",
                )
            )
        else:
            steps.append(
                GuidanceStep(
                    step_number=3,
                    title="Contact the Billing Department",
                    description=(
                        "Reach out to the billing department to discuss the charges "
                        "and ask questions about anything that's unclear."
                    ),
                    action_items=[
                        "Call the billing department during business hours",
                        "Ask for clarification on any confusing charges",
                        "Request correction of any errors you've identified",
                        "Ask about available discounts or payment options",
                    ],
                    tips=[
                        "Document every conversation with date, time, and name",
                        "Follow up phone calls with written confirmation",
                        "Don't agree to pay until issues are resolved",
                    ],
                )
            )

        # Step 4: Financial assistance
        steps.append(
            GuidanceStep(
                step_number=4,
                title="Explore Financial Assistance Options",
                description=(
                    "Many hospitals and providers offer financial assistance programs "
                    "for patients who qualify. This can significantly reduce your bill."
                ),
                action_items=[
                    "Ask about the hospital's charity care program",
                    "Inquire about income-based sliding scale discounts",
                    "Request a payment plan if you can't pay in full",
                    "Ask about prompt-pay discounts for paying quickly",
                ],
                tips=[
                    "Nonprofit hospitals are required to have financial assistance policies",
                    "You may qualify even with moderate income",
                    "Payment plans should not charge interest",
                ],
            )
        )

        # Step 5: Escalate if needed
        steps.append(
            GuidanceStep(
                step_number=5,
                title="Escalate if Necessary",
                description=(
                    "If the provider is unresponsive or you're unsatisfied with the resolution, "
                    "you have several escalation options available."
                ),
                action_items=[
                    "File a complaint with your state Attorney General",
                    "Contact your state insurance commissioner",
                    "File a complaint with CMS (for Medicare/Medicaid issues)",
                    "Consider consulting with a patient advocate or attorney",
                ],
                tips=[
                    "Regulatory complaints often get faster responses",
                    "Some states have medical billing advocates",
                    "Small claims court is an option for smaller amounts",
                ],
                timeline="Escalate after 30-60 days without resolution",
            )
        )

        return steps

    def _generate_document_checklist(
        self, bill: UploadedBill, analysis: Optional[BillAnalysis]
    ) -> DocumentChecklist:
        """Generate a checklist of documents needed."""
        return DocumentChecklist(
            required=[
                "Copy of the original bill",
                "Itemized bill (if different from original)",
                "Your insurance card (if applicable)",
                "Photo ID",
            ],
            recommended=[
                "Explanation of Benefits (EOB) from insurance",
                "Good Faith Estimate (if you received one)",
                "Medical records for the date of service",
                "Any prior authorizations or referrals",
                "Written correspondence with the provider",
                "Notes from phone calls (dates, names, what was discussed)",
            ],
            optional=[
                "Research on fair market rates for services",
                "Comparison prices from other providers",
                "Letter of medical necessity from your doctor",
                "Income documentation (for financial assistance)",
            ],
        )

    def _generate_escalation_paths(self) -> list[EscalationPath]:
        """Generate escalation options."""
        return [
            EscalationPath(
                name="State Attorney General",
                description="File a consumer complaint for unfair billing practices",
                when_to_use="Provider is unresponsive or charging clearly unreasonable rates",
                website="Find your state AG at naag.org",
            ),
            EscalationPath(
                name="State Insurance Commissioner",
                description="File a complaint about insurance-related billing issues",
                when_to_use="Insurance improperly denied coverage or provider balance billing",
                website="Find your state commissioner at naic.org",
            ),
            EscalationPath(
                name="CMS (Centers for Medicare & Medicaid Services)",
                description="Federal agency overseeing healthcare billing compliance",
                when_to_use="Provider violating price transparency rules or No Surprises Act",
                website="cms.gov/nosurprises",
            ),
            EscalationPath(
                name="Hospital Patient Advocate",
                description="Internal advocate who can help resolve billing disputes",
                when_to_use="First step for hospital bills; can often resolve issues quickly",
                contact_info="Ask the hospital for their Patient Advocate or Ombudsman",
            ),
            EscalationPath(
                name="Medical Billing Advocate",
                description="Professional who specializes in reviewing and disputing medical bills",
                when_to_use="Large bills with complex issues; they often work on contingency",
                website="billadvocates.com or claims.org",
            ),
            EscalationPath(
                name="Small Claims Court",
                description="Sue for billing errors or overcharges",
                when_to_use="Provider refuses to correct clear errors; amount within small claims limit",
                contact_info="Check your county courthouse for small claims procedures",
            ),
        ]

    def _generate_talking_points(
        self, bill: UploadedBill, analysis: Optional[BillAnalysis]
    ) -> list[str]:
        """Generate key talking points for negotiations."""
        points = [
            "I've reviewed my bill carefully and have concerns about some of the charges.",
            "I'd like to understand how each charge was calculated.",
            "I've researched fair market rates, and some charges appear to be above average.",
        ]

        if analysis and analysis.findings:
            has_overcharges = any(f.get("type") == "overcharge" for f in analysis.findings)
            if has_overcharges:
                points.append(
                    "Specific charges on this bill significantly exceed regional median rates."
                )

        points.extend([
            "What discounts or financial assistance programs are available?",
            "Can you match the cash-pay rate or negotiated insurance rate?",
            "I'm prepared to pay a fair amount, but I need the charges to be reasonable.",
            "If we can't resolve this, I may need to file a formal complaint.",
        ])

        return points

    def _generate_legal_rights(self) -> list[str]:
        """Generate information about patient legal rights."""
        return [
            "RIGHT TO ITEMIZED BILL: You have the right to receive an itemized bill showing each charge, service code, and description.",
            "PRICE TRANSPARENCY: Under federal rules, hospitals must publish their prices publicly, including cash rates and negotiated rates.",
            "NO SURPRISES ACT: If you're uninsured or paying cash, you're entitled to a Good Faith Estimate. Bills exceeding the GFE by $400+ can be disputed.",
            "BALANCE BILLING PROTECTION: In many states, you're protected from surprise bills for emergency services and certain out-of-network care.",
            "FAIR DEBT COLLECTION: Medical debt cannot be reported to credit bureaus for at least 180 days, and paid medical debt cannot be reported.",
            "NONPROFIT HOSPITAL REQUIREMENTS: Nonprofit hospitals must have financial assistance policies and cannot use aggressive collection tactics.",
            "DISPUTE RIGHTS: You have the right to dispute any charges you believe are incorrect, and the provider must investigate.",
        ]

    def get_guidance_summary(self, bill_id: UUID) -> dict:
        """Get a summary of the guidance for a bill."""
        guidance = self.get_guidance(bill_id)

        return {
            "bill_id": guidance.bill_id,
            "risk_tier": guidance.risk_tier,
            "estimated_savings": float(guidance.estimated_savings),
            "recommended_approach": guidance.recommended_approach,
            "total_steps": len(guidance.steps),
            "escalation_options": len(guidance.escalation_paths),
        }
