"""Dynamic checklist generator based on procedure and risk factors."""

from typing import Dict, List, Any, Optional
from decimal import Decimal

import structlog

logger = structlog.get_logger()


class ChecklistGenerator:
    """Generates personalized pre-procedure checklists based on risk factors."""

    # Base questions applicable to all procedures
    BASE_QUESTIONS = [
        {
            "question": "Can I get a written estimate of all charges before my procedure?",
            "category": "pricing",
            "priority": 1,
        },
        {
            "question": "Does this estimate include ALL providers who will be involved in my care?",
            "category": "providers",
            "priority": 1,
        },
        {
            "question": "Are all providers who will treat me in-network with my insurance?",
            "category": "network",
            "priority": 1,
        },
    ]

    # Procedure-specific questions
    PROCEDURE_QUESTIONS = {
        "surgical": [
            {
                "question": "Will an anesthesiologist be involved? Are they in my network?",
                "category": "anesthesia",
                "priority": 1,
            },
            {
                "question": "Will there be separate charges for the surgeon, assistant surgeon, or surgical assistants?",
                "category": "providers",
                "priority": 2,
            },
            {
                "question": "Does the price include surgical implants, devices, or materials?",
                "category": "materials",
                "priority": 2,
            },
            {
                "question": "What happens if I need an overnight stay that wasn't originally planned?",
                "category": "complications",
                "priority": 3,
            },
        ],
        "orthopedic": [
            {
                "question": "Is the cost of the implant/prosthetic included in the quoted price?",
                "category": "materials",
                "priority": 1,
            },
            {
                "question": "Will I need physical therapy afterward, and is that included?",
                "category": "followup",
                "priority": 2,
            },
            {
                "question": "What imaging (X-rays, MRI) will be needed before and after, and what do those cost?",
                "category": "imaging",
                "priority": 2,
            },
        ],
        "imaging": [
            {
                "question": "Will a radiologist charge separately for reading the results?",
                "category": "providers",
                "priority": 1,
            },
            {
                "question": "Is contrast material included in the quoted price?",
                "category": "materials",
                "priority": 2,
            },
            {
                "question": "Are there separate facility fees in addition to the technical fee?",
                "category": "facility",
                "priority": 2,
            },
        ],
        "endoscopy": [
            {
                "question": "If polyps are found and removed, will there be additional charges?",
                "category": "contingency",
                "priority": 1,
            },
            {
                "question": "Is the pathology lab work included if biopsies are taken?",
                "category": "lab",
                "priority": 1,
            },
            {
                "question": "Is sedation included, and is the anesthesiologist in-network?",
                "category": "anesthesia",
                "priority": 1,
            },
        ],
        "childbirth": [
            {
                "question": "What happens if an emergency C-section is needed? What would be the additional cost?",
                "category": "contingency",
                "priority": 1,
            },
            {
                "question": "Are pediatrician/neonatologist fees included for newborn care?",
                "category": "providers",
                "priority": 1,
            },
            {
                "question": "If my baby needs NICU care, what would that cost per day?",
                "category": "contingency",
                "priority": 2,
            },
            {
                "question": "Are epidural/anesthesia services included in the delivery package?",
                "category": "anesthesia",
                "priority": 1,
            },
            {
                "question": "What is included in the room and board charges, and are there upgrade options?",
                "category": "facility",
                "priority": 3,
            },
        ],
        "cardiac": [
            {
                "question": "If stents or other devices are needed, are those costs included?",
                "category": "materials",
                "priority": 1,
            },
            {
                "question": "What monitoring or additional procedures might be needed based on findings?",
                "category": "contingency",
                "priority": 2,
            },
            {
                "question": "Is cardiac rehabilitation included or recommended afterward?",
                "category": "followup",
                "priority": 3,
            },
        ],
        "spinal": [
            {
                "question": "What is the cost of hardware/implants (rods, screws, cages)?",
                "category": "materials",
                "priority": 1,
            },
            {
                "question": "Will neuromonitoring be used during surgery? Is that billed separately?",
                "category": "providers",
                "priority": 1,
            },
            {
                "question": "What is the expected length of hospital stay, and what if it's longer?",
                "category": "facility",
                "priority": 2,
            },
            {
                "question": "Will I need a back brace or other equipment after surgery?",
                "category": "materials",
                "priority": 3,
            },
        ],
    }

    # Risk-driven questions
    RISK_QUESTIONS = {
        "high_markup": [
            {
                "question": "Your quoted price is significantly above regional averages. Can you explain why, or offer a lower cash price?",
                "category": "negotiation",
                "priority": 1,
            },
            {
                "question": "Is there a prompt-pay discount or financial assistance available?",
                "category": "negotiation",
                "priority": 2,
            },
        ],
        "low_data_quality": [
            {
                "question": "Can I get a Good Faith Estimate in writing as required by the No Surprises Act?",
                "category": "legal",
                "priority": 1,
            },
            {
                "question": "What is your dispute resolution process if my final bill differs from the estimate?",
                "category": "legal",
                "priority": 2,
            },
        ],
        "inpatient": [
            {
                "question": "What is the daily room rate, and what does it include?",
                "category": "facility",
                "priority": 2,
            },
            {
                "question": "Will I be admitted as inpatient or held under observation status? (This affects insurance coverage)",
                "category": "insurance",
                "priority": 1,
            },
        ],
        "out_of_network_risk": [
            {
                "question": "Can you guarantee that ALL providers involved in my care will be in-network?",
                "category": "network",
                "priority": 1,
            },
            {
                "question": "If an out-of-network provider is used, will you limit my costs to in-network rates?",
                "category": "network",
                "priority": 1,
            },
            {
                "question": "Are you aware of the No Surprises Act protections for patients?",
                "category": "legal",
                "priority": 2,
            },
        ],
    }

    # Insurance-related questions
    INSURANCE_QUESTIONS = [
        {
            "question": "Has prior authorization been obtained from my insurance?",
            "category": "insurance",
            "priority": 1,
        },
        {
            "question": "What is my expected out-of-pocket cost after insurance?",
            "category": "insurance",
            "priority": 1,
        },
        {
            "question": "Is there anything that might not be covered by my plan?",
            "category": "insurance",
            "priority": 2,
        },
    ]

    # Final/closing questions
    CLOSING_QUESTIONS = [
        {
            "question": "Can I get all of this in writing before I schedule the procedure?",
            "category": "documentation",
            "priority": 1,
        },
        {
            "question": "What is your billing dispute process if I have questions about my bill?",
            "category": "billing",
            "priority": 3,
        },
    ]

    def generate_checklist(
        self,
        procedure_name: str,
        procedure_code: str,
        procedure_type: Optional[str] = None,
        risk_score: float = 5.0,
        risk_tier: str = "medium",
        risk_drivers: List[str] = None,
        rate_ratio: float = 1.0,
        has_payer: bool = False,
        confidence_tier: str = "medium",
        is_inpatient: bool = False,
    ) -> Dict[str, Any]:
        """
        Generate a personalized checklist based on procedure and risk factors.

        Args:
            procedure_name: Name of the procedure
            procedure_code: CPT/DRG code
            procedure_type: Category (surgical, imaging, etc.)
            risk_score: Calculated risk score (0-10)
            risk_tier: Risk tier (low, medium, high)
            risk_drivers: List of risk factor descriptions
            rate_ratio: Price markup ratio
            has_payer: Whether insurance was specified
            confidence_tier: Data quality tier
            is_inpatient: Whether procedure is inpatient

        Returns:
            Dictionary with categorized questions and metadata
        """
        questions = []
        added_questions = set()  # Track added questions to avoid duplicates

        # Determine procedure category
        proc_category = self._determine_procedure_category(procedure_name, procedure_type)

        # 1. Add base questions
        for q in self.BASE_QUESTIONS:
            if q["question"] not in added_questions:
                questions.append(q.copy())
                added_questions.add(q["question"])

        # 2. Add procedure-specific questions
        if proc_category in self.PROCEDURE_QUESTIONS:
            for q in self.PROCEDURE_QUESTIONS[proc_category]:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # 3. Add risk-driven questions
        # High markup
        if rate_ratio > 2.0:
            for q in self.RISK_QUESTIONS["high_markup"]:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # Low data quality
        if confidence_tier == "low":
            for q in self.RISK_QUESTIONS["low_data_quality"]:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # Inpatient
        if is_inpatient:
            for q in self.RISK_QUESTIONS["inpatient"]:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # High risk tier suggests OON risk
        if risk_tier == "high":
            for q in self.RISK_QUESTIONS["out_of_network_risk"]:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # 4. Add insurance questions if payer specified
        if has_payer:
            for q in self.INSURANCE_QUESTIONS:
                if q["question"] not in added_questions:
                    questions.append(q.copy())
                    added_questions.add(q["question"])

        # 5. Add closing questions
        for q in self.CLOSING_QUESTIONS:
            if q["question"] not in added_questions:
                questions.append(q.copy())
                added_questions.add(q["question"])

        # Sort by priority
        questions.sort(key=lambda x: x["priority"])

        # Group by category
        categorized = self._categorize_questions(questions)

        # Generate risk-specific explanations
        explanations = self._generate_explanations(
            risk_drivers=risk_drivers or [],
            rate_ratio=rate_ratio,
            confidence_tier=confidence_tier,
            proc_category=proc_category,
        )

        return {
            "procedure": {
                "name": procedure_name,
                "code": procedure_code,
                "category": proc_category,
            },
            "risk_summary": {
                "score": risk_score,
                "tier": risk_tier,
                "drivers": risk_drivers or [],
            },
            "questions": [q["question"] for q in questions],  # Flat list for simple use
            "questions_by_category": categorized,
            "explanations": explanations,
            "total_questions": len(questions),
            "disclaimer": (
                "This checklist is for educational purposes only. It is not medical, legal, or insurance advice. "
                "Always verify information directly with your healthcare provider and insurance company."
            ),
        }

    def _determine_procedure_category(
        self, procedure_name: str, procedure_type: Optional[str]
    ) -> str:
        """Determine the procedure category for question selection."""
        name_lower = procedure_name.lower()

        # Check explicit type first
        if procedure_type:
            return procedure_type.lower()

        # Infer from name - order matters, more specific first
        # Childbirth (check early because it might contain 'section')
        if any(kw in name_lower for kw in ["cesarean", "c-section", "csection", "delivery", "birth", "labor", "vaginal", "obstetric"]):
            return "childbirth"

        # Orthopedic
        if any(kw in name_lower for kw in ["knee", "hip", "shoulder", "rotator", "joint", "arthro", "replacement", "arthroplasty"]):
            return "orthopedic"

        # Spinal (check before general surgical)
        if any(kw in name_lower for kw in ["spinal", "spine", "fusion", "lumbar", "cervical", "back", "vertebra"]):
            return "spinal"

        # Cardiac
        if any(kw in name_lower for kw in ["cardiac", "heart", "cath", "stent", "angioplasty", "coronary"]):
            return "cardiac"

        # Imaging
        if any(kw in name_lower for kw in ["mri", "ct", "scan", "x-ray", "imaging", "ultrasound", "tomography"]):
            return "imaging"

        # Endoscopy
        if any(kw in name_lower for kw in ["colonoscopy", "endoscopy", "egd", "scope", "gastro"]):
            return "endoscopy"

        # General surgical (catch-all for surgical procedures)
        if any(kw in name_lower for kw in ["surgery", "repair", "removal", "ectomy", "otomy", "plasty", "appendix", "gallbladder", "cholecyst", "hernia"]):
            return "surgical"

        return "general"

    def _categorize_questions(self, questions: List[Dict]) -> Dict[str, List[str]]:
        """Group questions by category."""
        categories = {}
        for q in questions:
            cat = q.get("category", "general")
            cat_display = cat.replace("_", " ").title()
            if cat_display not in categories:
                categories[cat_display] = []
            categories[cat_display].append(q["question"])
        return categories

    def _generate_explanations(
        self,
        risk_drivers: List[str],
        rate_ratio: float,
        confidence_tier: str,
        proc_category: str,
    ) -> List[Dict[str, str]]:
        """Generate explanations for why certain questions are important."""
        explanations = []

        # Rate ratio explanation
        if rate_ratio > 3.0:
            explanations.append({
                "title": "High Markup Alert",
                "text": (
                    f"This hospital's pricing is {int((rate_ratio-1)*100)}% above the cash baseline. "
                    "This significant markup may indicate room for negotiation or suggest looking at alternatives."
                ),
            })
        elif rate_ratio > 2.0:
            explanations.append({
                "title": "Above-Average Pricing",
                "text": (
                    f"The negotiated rate is {int((rate_ratio-1)*100)}% above the cash price. "
                    "Consider asking about cash-pay discounts or comparing with nearby facilities."
                ),
            })

        # Data quality explanation
        if confidence_tier == "low":
            explanations.append({
                "title": "Limited Price Data",
                "text": (
                    "We have limited pricing data for this hospital. The No Surprises Act requires providers "
                    "to give you a Good Faith Estimate in writing. Request this before scheduling."
                ),
            })

        # Procedure-specific explanations
        proc_explanations = {
            "surgical": {
                "title": "Surgical Procedure Considerations",
                "text": (
                    "Surgical procedures often involve multiple providers billing separately: surgeon, anesthesiologist, "
                    "surgical assistant, pathologist (if biopsies taken), and the facility. Confirm all are in-network."
                ),
            },
            "orthopedic": {
                "title": "Orthopedic Implant Costs",
                "text": (
                    "Joint replacements and orthopedic surgeries often involve expensive implants or prosthetics. "
                    "These can be billed separately and may cost thousands of dollars. Confirm if included."
                ),
            },
            "childbirth": {
                "title": "Childbirth Billing Complexity",
                "text": (
                    "Childbirth involves multiple potential charges: labor & delivery, anesthesia, newborn care, "
                    "and possibly NICU if needed. Emergency C-sections can triple costs. Understand your coverage."
                ),
            },
            "spinal": {
                "title": "Spinal Surgery Costs",
                "text": (
                    "Spinal procedures often involve expensive hardware (rods, screws, cages) and may require "
                    "neuromonitoring during surgery. These are frequently billed separately."
                ),
            },
        }

        if proc_category in proc_explanations:
            explanations.append(proc_explanations[proc_category])

        # Add risk driver explanations
        for driver in risk_drivers[:2]:  # Limit to top 2
            explanations.append({
                "title": "Risk Factor",
                "text": driver,
            })

        return explanations
