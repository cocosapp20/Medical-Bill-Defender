"""
No Surprises Act Checker (Filter 3: The Legal Technicality)

Checks for violations of the No Surprises Act (Public Law 116-260)
that protect patients from surprise medical bills.

Key protections:
- Emergency services must be billed at in-network rates
- No balance billing for emergency services
- Out-of-network providers at in-network facilities cannot balance bill
- Required disclosures and consent requirements

Reference: https://www.cms.gov/nosurprises
Effective: January 1, 2022
"""

import logging
from dataclasses import dataclass, field
from decimal import Decimal
from typing import Optional, List, Dict, Any
from datetime import date, datetime
from enum import Enum

from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)


class ServiceType(Enum):
    """Types of medical services for NSA analysis."""
    EMERGENCY = "emergency"
    NON_EMERGENCY = "non_emergency"
    AIR_AMBULANCE = "air_ambulance"
    POST_STABILIZATION = "post_stabilization"


class ProviderNetworkStatus(Enum):
    """Network status of provider."""
    IN_NETWORK = "in_network"
    OUT_OF_NETWORK = "out_of_network"
    UNKNOWN = "unknown"


@dataclass
class NSAViolation:
    """A detected No Surprises Act violation."""
    violation_type: str
    severity: str  # critical, high, medium
    description: str
    disputed_amount: Decimal
    legal_citation: str
    recommended_action: str
    evidence_needed: List[str] = field(default_factory=list)


@dataclass
class NSACheckResult:
    """Result of No Surprises Act compliance check."""
    violations_found: List[NSAViolation]
    is_protected: bool  # Whether patient has NSA protections
    total_disputed_amount: Decimal
    recommended_action: str
    patient_rights: List[str]
    next_steps: List[str]


# CPT codes that typically indicate emergency services
EMERGENCY_CPT_CODES = {
    # Emergency Department E&M
    '99281', '99282', '99283', '99284', '99285',
    # Critical Care
    '99291', '99292',
    # Emergency procedures
    '99288',  # Physician direction of EMS
}

# Revenue codes for emergency services
EMERGENCY_REVENUE_CODES = {
    '0450', '0451', '0452', '0456', '0459',  # Emergency room
    '0981',  # Emergency room professional fees
}

# Provider types often involved in surprise billing
ANCILLARY_PROVIDER_TYPES = {
    'anesthesiology': 'Anesthesiologist',
    'radiology': 'Radiologist',
    'pathology': 'Pathologist',
    'emergency_medicine': 'Emergency Physician',
    'neonatology': 'Neonatologist',
    'assistant_surgeon': 'Assistant Surgeon',
}

# CPT codes by specialty (commonly billed separately by OON providers)
SPECIALTY_CPT_CODES = {
    'anesthesiology': {
        '00100', '00102', '00103', '00104',  # Anesthesia head
        '00120', '00124', '00126',  # Anesthesia face
        '00140', '00142', '00144', '00145', '00147', '00148',  # Anesthesia eye
        '00160', '00162', '00164',  # Anesthesia nose/accessory sinuses
        '00170', '00172', '00174', '00176',  # Anesthesia mouth
        '00190', '00192',  # Anesthesia face/skull
        '00210', '00211', '00212', '00214', '00215', '00216', '00218', '00220', '00222',  # Anesthesia intracranial
        '00300', '00320', '00322', '00326', '00350', '00352',  # Anesthesia neck/chest
        '00400', '00402', '00404', '00406', '00410', '00450', '00454', '00470', '00472', '00474',  # Anesthesia spine/abdomen
        '00500', '00520', '00522', '00524', '00528', '00529', '00530', '00532', '00534', '00537', '00539',  # Anesthesia thorax
        '00540', '00541', '00542', '00546', '00548', '00550', '00560', '00562', '00563', '00566', '00567',  # Anesthesia thorax continued
        '00580', '00600', '00604', '00620', '00625', '00626', '00630', '00632', '00635', '00640',  # Anesthesia spine/pelvis
    },
    'radiology': {
        # Common radiology interpretation codes
        '70010', '70015', '70030', '70100', '70110', '70120', '70130', '70134', '70140', '70150',
        '70160', '70170', '70190', '70200', '70210', '70220', '70240', '70250', '70260',
        '71010', '71015', '71020', '71021', '71022', '71030', '71035', '71046', '71047', '71048',
    },
    'pathology': {
        '88300', '88302', '88304', '88305', '88307', '88309',  # Surgical pathology
        '88312', '88313', '88314', '88319', '88321', '88323', '88325',
    },
}


class NoSurprisesActService:
    """
    Check bills for No Surprises Act compliance.

    The NSA protects patients from surprise bills in these scenarios:
    1. Emergency services (regardless of network status)
    2. Air ambulance services from OON providers
    3. OON providers at in-network facilities
    4. Post-stabilization care without proper consent
    """

    def __init__(self, db: Session):
        self.db = db

    def check_bill(
        self,
        bill_date: date,
        service_type: ServiceType,
        facility_network_status: ProviderNetworkStatus,
        has_insurance: bool,
        total_billed: Decimal,
        patient_responsibility: Decimal,
        line_items: List[Dict[str, Any]],
        received_good_faith_estimate: bool = False,
        signed_consent_waiver: bool = False,
        provider_gave_notice: bool = False,
    ) -> NSACheckResult:
        """
        Check a medical bill for No Surprises Act violations.

        Args:
            bill_date: Date of service
            service_type: Emergency, non-emergency, air ambulance, etc.
            facility_network_status: Whether facility is in/out of network
            has_insurance: Whether patient has insurance
            total_billed: Total amount billed
            patient_responsibility: Amount patient is being asked to pay
            line_items: List of charges with CPT codes and provider info
            received_good_faith_estimate: For uninsured - received GFE?
            signed_consent_waiver: Did patient sign consent for OON services?
            provider_gave_notice: Did provider give 72-hour notice?

        Returns:
            NSACheckResult with violations and recommendations
        """
        # NSA only applies to services after Jan 1, 2022
        nsa_effective_date = date(2022, 1, 1)
        if bill_date < nsa_effective_date:
            return NSACheckResult(
                violations_found=[],
                is_protected=False,
                total_disputed_amount=Decimal('0'),
                recommended_action="NSA does not apply - service was before January 1, 2022",
                patient_rights=[],
                next_steps=[],
            )

        violations = []

        # Check various NSA protections
        violations.extend(self._check_emergency_protections(
            service_type, facility_network_status, patient_responsibility, line_items
        ))

        violations.extend(self._check_ancillary_provider_violations(
            facility_network_status, line_items, signed_consent_waiver, provider_gave_notice
        ))

        if not has_insurance:
            violations.extend(self._check_good_faith_estimate_violations(
                received_good_faith_estimate, total_billed
            ))

        violations.extend(self._check_balance_billing_violations(
            service_type, facility_network_status, patient_responsibility, line_items
        ))

        # Calculate totals
        total_disputed = sum(v.disputed_amount for v in violations)
        is_protected = (
            service_type == ServiceType.EMERGENCY or
            service_type == ServiceType.AIR_AMBULANCE or
            (facility_network_status == ProviderNetworkStatus.IN_NETWORK and
             self._has_oon_ancillary_providers(line_items))
        )

        # Generate recommendations
        if violations:
            if any(v.severity == 'critical' for v in violations):
                recommended_action = (
                    f"FILE FEDERAL COMPLAINT for {len(violations)} No Surprises Act violation(s). "
                    f"Disputed amount: ${total_disputed:,.2f}. "
                    f"You are legally protected from these charges."
                )
            else:
                recommended_action = (
                    f"DISPUTE BILL citing No Surprises Act protections. "
                    f"Disputed amount: ${total_disputed:,.2f}."
                )
        else:
            recommended_action = "No NSA violations detected. Proceed to price analysis."

        patient_rights = self._get_patient_rights(service_type, has_insurance)
        next_steps = self._get_next_steps(violations, has_insurance)

        return NSACheckResult(
            violations_found=violations,
            is_protected=is_protected,
            total_disputed_amount=total_disputed,
            recommended_action=recommended_action,
            patient_rights=patient_rights,
            next_steps=next_steps,
        )

    def _check_emergency_protections(
        self,
        service_type: ServiceType,
        facility_network_status: ProviderNetworkStatus,
        patient_responsibility: Decimal,
        line_items: List[Dict[str, Any]],
    ) -> List[NSAViolation]:
        """Check emergency service protections."""
        violations = []

        if service_type != ServiceType.EMERGENCY:
            return violations

        # Emergency services have full NSA protection regardless of network status
        oon_charges = self._get_oon_charges(line_items)

        if oon_charges > Decimal('0'):
            violations.append(NSAViolation(
                violation_type='emergency_balance_bill',
                severity='critical',
                description=(
                    f"ILLEGAL BALANCE BILLING for emergency services. "
                    f"Under the No Surprises Act, you cannot be billed more than "
                    f"in-network cost-sharing for emergency services, regardless of "
                    f"whether the facility or providers were in your network."
                ),
                disputed_amount=oon_charges,
                legal_citation="No Surprises Act, Public Law 116-260, Section 2799A-1",
                recommended_action=(
                    f"Demand removal of ${oon_charges:,.2f} in excess charges. "
                    f"Emergency services must be billed at in-network rates."
                ),
                evidence_needed=[
                    "Copy of bill showing out-of-network charges",
                    "Insurance EOB showing in-network benefit levels",
                    "Emergency room records showing date/time of service",
                ],
            ))

        return violations

    def _check_ancillary_provider_violations(
        self,
        facility_network_status: ProviderNetworkStatus,
        line_items: List[Dict[str, Any]],
        signed_consent_waiver: bool,
        provider_gave_notice: bool,
    ) -> List[NSAViolation]:
        """Check for surprise billing from OON ancillary providers at INN facilities."""
        violations = []

        # Only applies if facility is in-network
        if facility_network_status != ProviderNetworkStatus.IN_NETWORK:
            return violations

        # Look for OON ancillary providers
        for item in line_items:
            cpt_code = item.get('cpt_code', '')
            provider_network = item.get('provider_network_status', 'unknown')
            provider_type = item.get('provider_type', '').lower()
            charge_amount = Decimal(str(item.get('amount', 0)))

            # Check if this is an ancillary specialty code
            is_ancillary = False
            specialty = None
            for spec, codes in SPECIALTY_CPT_CODES.items():
                if cpt_code in codes:
                    is_ancillary = True
                    specialty = spec
                    break

            if not is_ancillary:
                # Check by provider type
                for spec in ANCILLARY_PROVIDER_TYPES:
                    if spec in provider_type:
                        is_ancillary = True
                        specialty = spec
                        break

            if is_ancillary and provider_network == 'out_of_network':
                # Check consent requirements
                if not signed_consent_waiver or not provider_gave_notice:
                    violations.append(NSAViolation(
                        violation_type='oon_ancillary_at_inn_facility',
                        severity='critical',
                        description=(
                            f"SURPRISE BILL from out-of-network {ANCILLARY_PROVIDER_TYPES.get(specialty, 'provider')} "
                            f"at an in-network facility. Under NSA, you cannot be balance billed "
                            f"unless you received notice 72 hours in advance AND signed a consent waiver."
                        ),
                        disputed_amount=charge_amount,
                        legal_citation="No Surprises Act, Section 2799A-1(b), Ancillary Services",
                        recommended_action=(
                            f"Dispute ${charge_amount:,.2f} charge. Provider must accept "
                            f"in-network rate unless proper consent was obtained."
                        ),
                        evidence_needed=[
                            "Proof facility was in-network with your insurance",
                            "Copy of bill showing provider's separate charge",
                            "Confirmation you did NOT sign consent waiver (or didn't receive 72hr notice)",
                        ],
                    ))

        return violations

    def _check_good_faith_estimate_violations(
        self,
        received_gfe: bool,
        total_billed: Decimal,
    ) -> List[NSAViolation]:
        """Check Good Faith Estimate requirements for uninsured patients."""
        violations = []

        if not received_gfe:
            violations.append(NSAViolation(
                violation_type='no_good_faith_estimate',
                severity='high',
                description=(
                    "MISSING GOOD FAITH ESTIMATE. Under the No Surprises Act, "
                    "uninsured/self-pay patients must receive a written estimate "
                    "of expected charges before scheduled services."
                ),
                disputed_amount=Decimal('0'),  # Can't quantify without knowing the variance
                legal_citation="No Surprises Act, Section 2799B-6, Good Faith Estimates",
                recommended_action=(
                    "Request a Good Faith Estimate for any future services. "
                    "For this bill, you may have grounds to dispute if actual charges "
                    "significantly exceed what you were told verbally."
                ),
                evidence_needed=[
                    "Documentation that no written estimate was provided",
                    "Any records of verbal cost estimates given",
                ],
            ))

        return violations

    def _check_balance_billing_violations(
        self,
        service_type: ServiceType,
        facility_network_status: ProviderNetworkStatus,
        patient_responsibility: Decimal,
        line_items: List[Dict[str, Any]],
    ) -> List[NSAViolation]:
        """Check for illegal balance billing."""
        violations = []

        # For emergency and air ambulance, calculate potential illegal balance billing
        if service_type in [ServiceType.EMERGENCY, ServiceType.AIR_AMBULANCE]:
            # Sum up any charges beyond typical in-network cost sharing
            for item in line_items:
                if item.get('is_balance_bill', False):
                    amount = Decimal(str(item.get('amount', 0)))
                    violations.append(NSAViolation(
                        violation_type='illegal_balance_bill',
                        severity='critical',
                        description=(
                            f"ILLEGAL BALANCE BILL of ${amount:,.2f}. "
                            f"Balance billing is prohibited for "
                            f"{'emergency' if service_type == ServiceType.EMERGENCY else 'air ambulance'} services."
                        ),
                        disputed_amount=amount,
                        legal_citation="No Surprises Act, Section 2799A-1(a)(1)",
                        recommended_action=(
                            f"Demand immediate removal of ${amount:,.2f} balance bill. "
                            f"This charge is federally prohibited."
                        ),
                        evidence_needed=[
                            "Copy of bill showing balance bill amount",
                            "Insurance EOB showing allowed amount and patient responsibility",
                        ],
                    ))

        return violations

    def _get_oon_charges(self, line_items: List[Dict[str, Any]]) -> Decimal:
        """Calculate total out-of-network charges from line items."""
        total = Decimal('0')
        for item in line_items:
            if item.get('provider_network_status') == 'out_of_network':
                total += Decimal(str(item.get('amount', 0)))
        return total

    def _has_oon_ancillary_providers(self, line_items: List[Dict[str, Any]]) -> bool:
        """Check if bill has any OON ancillary providers."""
        for item in line_items:
            cpt_code = item.get('cpt_code', '')
            provider_network = item.get('provider_network_status', 'unknown')

            if provider_network == 'out_of_network':
                for specialty_codes in SPECIALTY_CPT_CODES.values():
                    if cpt_code in specialty_codes:
                        return True
        return False

    def _get_patient_rights(self, service_type: ServiceType, has_insurance: bool) -> List[str]:
        """Get list of patient rights under NSA."""
        rights = [
            "You have the right to receive a clear bill with no surprise charges",
            "You have the right to dispute bills through the provider's patient-pay dispute process",
        ]

        if has_insurance:
            rights.extend([
                "For emergency services, you only owe your in-network cost-sharing amount",
                "Out-of-network providers at in-network facilities cannot balance bill you without consent",
                "If you receive a surprise bill, you can file a complaint with HHS",
            ])
        else:
            rights.extend([
                "You have the right to a Good Faith Estimate before scheduled services",
                "If actual charges exceed the estimate by $400+, you can dispute the bill",
                "You can use the federal patient-provider dispute resolution process",
            ])

        if service_type == ServiceType.EMERGENCY:
            rights.append(
                "Emergency services must be covered at in-network rates regardless of where you receive care"
            )

        return rights

    def _get_next_steps(self, violations: List[NSAViolation], has_insurance: bool) -> List[str]:
        """Get recommended next steps based on violations found."""
        if not violations:
            return ["No NSA violations found - proceed with standard bill negotiation"]

        steps = [
            "1. Send written dispute citing specific No Surprises Act violations",
            "2. Include copies of the bill, EOB, and any relevant documentation",
            "3. Request a written response within 30 days",
        ]

        if any(v.severity == 'critical' for v in violations):
            steps.extend([
                "4. File complaint with HHS: 1-800-985-3059 or cms.gov/nosurprises",
                "5. File complaint with your state insurance commissioner",
                "6. Consider contacting a patient advocate or healthcare attorney",
            ])

        if has_insurance:
            steps.append("Contact your insurance company to report the surprise bill")

        return steps

    def generate_nsa_dispute_letter(
        self,
        patient_name: str,
        provider_name: str,
        account_number: str,
        service_date: date,
        violations: List[NSAViolation],
        total_disputed: Decimal,
    ) -> str:
        """Generate a dispute letter citing NSA violations."""

        violation_details = "\n\n".join([
            f"VIOLATION {i+1}: {v.violation_type.upper().replace('_', ' ')}\n"
            f"Description: {v.description}\n"
            f"Disputed Amount: ${v.disputed_amount:,.2f}\n"
            f"Legal Citation: {v.legal_citation}\n"
            f"Required Action: {v.recommended_action}"
            for i, v in enumerate(violations)
        ])

        letter = f"""
{date.today().strftime('%B %d, %Y')}

{provider_name}
Billing Department
Attn: Patient Disputes

RE: FORMAL DISPUTE - No Surprises Act Violation
Patient Name: {patient_name}
Account Number: {account_number}
Date of Service: {service_date.strftime('%B %d, %Y')}
Total Disputed: ${total_disputed:,.2f}

To Whom It May Concern:

I am writing to formally dispute charges on my account that violate the federal
No Surprises Act (Public Law 116-260), effective January 1, 2022.

The No Surprises Act protects patients from surprise medical bills for emergency
services, air ambulance services, and services from out-of-network providers at
in-network facilities. Your billing practices have violated these protections.

IDENTIFIED VIOLATIONS:

{violation_details}

LEGAL AUTHORITY:

Under the No Surprises Act (Public Law 116-260), as implemented by the
Departments of HHS, Labor, and Treasury (45 CFR Part 149, 26 CFR Part 54,
29 CFR Part 2590):

1. Providers are prohibited from balance billing patients for emergency services
   beyond in-network cost-sharing amounts.

2. Out-of-network providers at in-network facilities may not balance bill unless
   they provide notice 72 hours in advance AND obtain written consent.

3. Violations may result in federal enforcement action and civil monetary penalties.

DEMANDED ACTION:

1. Immediately remove or correct the disputed charges totaling ${total_disputed:,.2f}
2. Reprocess this bill in compliance with the No Surprises Act
3. Provide a corrected bill within 30 days
4. Cease any collection activity on this account

If these charges are not corrected, I will file formal complaints with:
- The Centers for Medicare & Medicaid Services (CMS)
- The Department of Health and Human Services Office of Inspector General
- My state insurance commissioner
- My state attorney general

I reserve all rights under federal and state law.

Sincerely,

{patient_name}

CC: [Insurance Company, if applicable]
    HHS No Surprises Help Desk
"""
        return letter.strip()


def quick_nsa_check(
    service_date: date,
    is_emergency: bool,
    facility_in_network: bool,
    has_insurance: bool,
    total_billed: float,
    has_oon_providers: bool = False,
) -> Dict[str, Any]:
    """
    Quick NSA compliance check.

    Args:
        service_date: Date of service
        is_emergency: Was this emergency care?
        facility_in_network: Is the facility in-network?
        has_insurance: Does patient have insurance?
        total_billed: Total amount billed
        has_oon_providers: Were there OON providers at INN facility?
    """
    service = NoSurprisesActService(None)

    service_type = ServiceType.EMERGENCY if is_emergency else ServiceType.NON_EMERGENCY
    facility_status = (
        ProviderNetworkStatus.IN_NETWORK if facility_in_network
        else ProviderNetworkStatus.OUT_OF_NETWORK
    )

    # Simplified check - in real use, would have full line items
    result = service.check_bill(
        bill_date=service_date,
        service_type=service_type,
        facility_network_status=facility_status,
        has_insurance=has_insurance,
        total_billed=Decimal(str(total_billed)),
        patient_responsibility=Decimal(str(total_billed)),
        line_items=[],
        received_good_faith_estimate=True,  # Assume yes for quick check
    )

    return {
        'is_protected': result.is_protected,
        'violations_found': len(result.violations_found),
        'total_disputed': float(result.total_disputed_amount),
        'recommended_action': result.recommended_action,
        'patient_rights': result.patient_rights,
        'next_steps': result.next_steps,
    }
