// Medical Bill Defender - Balance Billing / No Surprises Act Filter
// Checks for illegal balance billing under the No Surprises Act (NSA)

import { BillWithDetails } from '../index';

// ============================================================================
// TYPES
// ============================================================================

export interface BalanceBillingResult {
  violation: boolean;
  violationType: BalanceBillingViolationType | null;
  disputeAmount: number | null;
  applicableLaw: string;
  notes: string;
  recommendation: string;
  supportingFacts: string[];
}

export type BalanceBillingViolationType =
  | 'out_of_network_at_in_network_facility'  // NSA core protection
  | 'emergency_services'                       // NSA emergency protection
  | 'air_ambulance'                           // NSA air ambulance protection
  | 'ancillary_services'                      // NSA ancillary (anesthesia, radiology, etc.)
  | 'state_law_violation';                    // State-specific protections

// ============================================================================
// STATE BALANCE BILLING LAWS
// States with additional protections beyond the federal No Surprises Act
// ============================================================================

const STATE_BALANCE_BILLING_LAWS: Record<string, {
  hasComprehensiveLaw: boolean;
  appliesToHMO: boolean;
  appliesToPPO: boolean;
  emergencyProtection: boolean;
  nonEmergencyProtection: boolean;
  notes: string;
}> = {
  CA: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: true,
    emergencyProtection: true,
    nonEmergencyProtection: true,
    notes: 'California AB 72 provides strong protections against balance billing.',
  },
  NY: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: true,
    emergencyProtection: true,
    nonEmergencyProtection: true,
    notes: 'New York\'s Emergency Medical Services and Surprise Bill Law provides comprehensive protections.',
  },
  TX: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: true,
    emergencyProtection: true,
    nonEmergencyProtection: true,
    notes: 'Texas SB 1264 protects patients from surprise medical bills.',
  },
  FL: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: false,
    emergencyProtection: true,
    nonEmergencyProtection: true,
    notes: 'Florida HB 221 provides protections primarily for HMO patients.',
  },
  CO: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: true,
    emergencyProtection: true,
    nonEmergencyProtection: true,
    notes: 'Colorado has comprehensive balance billing protections.',
  },
  IL: {
    hasComprehensiveLaw: true,
    appliesToHMO: true,
    appliesToPPO: false,
    emergencyProtection: true,
    nonEmergencyProtection: false,
    notes: 'Illinois protects HMO members from emergency balance billing.',
  },
  // Add more states as needed...
};

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export async function checkBalanceBilling(bill: BillWithDetails): Promise<BalanceBillingResult> {
  const { user } = bill;
  const supportingFacts: string[] = [];

  // 1. Check if user has insurance (balance billing only applies to insured patients)
  if (!bill.hasInsurance) {
    return {
      violation: false,
      violationType: null,
      disputeAmount: null,
      applicableLaw: 'N/A',
      notes: 'Balance billing protections apply to insured patients. As an uninsured patient, you may still negotiate prices but balance billing laws do not apply.',
      recommendation: 'Focus on charity care eligibility and price negotiation instead.',
      supportingFacts: ['Patient is uninsured - balance billing laws do not apply'],
    };
  }

  // 2. Check for emergency services
  if (bill.isEmergency) {
    return checkEmergencyBalanceBilling(bill, supportingFacts);
  }

  // 3. Check for out-of-network at in-network facility scenario
  const outOfNetworkCheck = await checkOutOfNetworkAtInNetwork(bill, supportingFacts);
  if (outOfNetworkCheck.violation) {
    return outOfNetworkCheck;
  }

  // 4. Check state-specific laws
  const stateLawCheck = checkStateLaws(bill, supportingFacts);
  if (stateLawCheck.violation) {
    return stateLawCheck;
  }

  // 5. No violation found
  return {
    violation: false,
    violationType: null,
    disputeAmount: null,
    applicableLaw: 'No Surprises Act',
    notes: 'Based on the information provided, this bill does not appear to violate balance billing protections. However, if you received care from an out-of-network provider without prior notice, you may still have recourse.',
    recommendation: 'If you believe you received surprise out-of-network care, contact your insurance company and the provider\'s billing department.',
    supportingFacts,
  };
}

// ============================================================================
// EMERGENCY SERVICES CHECK
// ============================================================================

function checkEmergencyBalanceBilling(
  bill: BillWithDetails,
  supportingFacts: string[]
): BalanceBillingResult {
  supportingFacts.push('Service was provided as emergency care');
  supportingFacts.push('No Surprises Act protects patients from balance billing for emergency services');

  // For emergency services, ANY out-of-network charges beyond in-network cost-sharing are prohibited
  const totalBilled = bill.totalBilled ? Number(bill.totalBilled) : 0;

  // Estimate the protected amount (this would need insurance info for accuracy)
  // For now, flag if emergency bill seems high
  const estimatedDispute = totalBilled * 0.4; // Rough estimate - actual would depend on insurance

  return {
    violation: true,
    violationType: 'emergency_services',
    disputeAmount: estimatedDispute,
    applicableLaw: 'No Surprises Act, 42 U.S.C. § 300gg-111',
    notes: generateEmergencyNotes(),
    recommendation: generateEmergencyRecommendation(),
    supportingFacts,
  };
}

function generateEmergencyNotes(): string {
  return `
EMERGENCY SERVICES PROTECTION

Under the No Surprises Act (effective January 1, 2022), patients receiving emergency services are protected from balance billing.

KEY PROTECTIONS:
• You cannot be billed more than in-network cost-sharing amounts
• This applies regardless of whether the facility or providers are in-network
• Applies to all emergency services until you are stabilized
• Applies to post-stabilization care unless specific consent requirements are met

WHAT THIS MEANS:
If this bill includes charges from out-of-network providers (doctors, anesthesiologists, radiologists, etc.) at an emergency facility, you should only owe your in-network deductible, copay, or coinsurance.

The provider must work out payment with your insurance company - they cannot bill you for the difference.
`.trim();
}

function generateEmergencyRecommendation(): string {
  return `
RECOMMENDED ACTIONS:

1. CONTACT YOUR INSURANCE COMPANY
   - Ask what your in-network cost-sharing would be for these services
   - Confirm they've processed the claim correctly under NSA rules

2. DISPUTE THE BALANCE
   - Send a dispute letter citing the No Surprises Act
   - State that you received emergency services and cannot be balance billed

3. FILE A COMPLAINT IF NEEDED
   - CMS No Surprises Help Desk: 1-800-985-3059
   - File at: cms.gov/nosurprises
   - Your state insurance commissioner

4. DO NOT PAY the balance billed amount until resolved
`.trim();
}

// ============================================================================
// OUT-OF-NETWORK AT IN-NETWORK FACILITY CHECK
// ============================================================================

async function checkOutOfNetworkAtInNetwork(
  bill: BillWithDetails,
  supportingFacts: string[]
): Promise<BalanceBillingResult> {
  // This would ideally check if:
  // 1. The facility was in-network
  // 2. Any providers who treated the patient were out-of-network
  // 3. The patient didn't consent in advance

  // For now, we'll flag based on common indicators
  // In production, this would integrate with insurance verification

  // Check for common out-of-network provider types
  const lineItemDescriptions = bill.lineItems
    .map(item => item.description?.toLowerCase() || '')
    .join(' ');

  const suspectedOutOfNetworkProviders: string[] = [];

  if (lineItemDescriptions.includes('anesthesia') || lineItemDescriptions.includes('anesthesiology')) {
    suspectedOutOfNetworkProviders.push('Anesthesiology');
  }
  if (lineItemDescriptions.includes('radiology') || lineItemDescriptions.includes('radiologist')) {
    suspectedOutOfNetworkProviders.push('Radiology');
  }
  if (lineItemDescriptions.includes('pathology') || lineItemDescriptions.includes('pathologist')) {
    suspectedOutOfNetworkProviders.push('Pathology');
  }
  if (lineItemDescriptions.includes('assistant surgeon')) {
    suspectedOutOfNetworkProviders.push('Assistant Surgeon');
  }

  if (suspectedOutOfNetworkProviders.length === 0) {
    return {
      violation: false,
      violationType: null,
      disputeAmount: null,
      applicableLaw: 'No Surprises Act',
      notes: 'No obvious indicators of out-of-network ancillary services detected.',
      recommendation: 'Verify with your insurance that all providers were in-network.',
      supportingFacts,
    };
  }

  supportingFacts.push(`Bill includes services from: ${suspectedOutOfNetworkProviders.join(', ')}`);
  supportingFacts.push('These specialties are commonly out-of-network even at in-network facilities');

  return {
    violation: true,
    violationType: 'ancillary_services',
    disputeAmount: null, // Would need more info to calculate
    applicableLaw: 'No Surprises Act, 42 U.S.C. § 300gg-111',
    notes: generateAncillaryNotes(suspectedOutOfNetworkProviders),
    recommendation: generateAncillaryRecommendation(suspectedOutOfNetworkProviders),
    supportingFacts,
  };
}

function generateAncillaryNotes(providers: string[]): string {
  return `
POTENTIAL OUT-OF-NETWORK ANCILLARY SERVICES

Your bill includes charges for: ${providers.join(', ')}

These specialties are frequently out-of-network even at in-network hospitals. Under the No Surprises Act, if:

1. You went to an in-network hospital
2. You didn't choose these specific providers
3. You didn't sign advance consent to out-of-network care

Then these providers CANNOT balance bill you beyond your in-network cost-sharing.

COMMON SCENARIO:
You have surgery at an in-network hospital, but the anesthesiologist assigned to your case is out-of-network. Before 2022, they could bill you thousands of dollars. Now, they must accept your insurance's payment plus your in-network cost-sharing.
`.trim();
}

function generateAncillaryRecommendation(providers: string[]): string {
  return `
RECOMMENDED ACTIONS:

1. CHECK YOUR EOB (Explanation of Benefits)
   - Did your insurance process these as out-of-network?
   - What's the difference between "amount billed" and "amount allowed"?

2. VERIFY CONSENT
   - Did you sign any documents agreeing to out-of-network care?
   - If not, the No Surprises Act protects you

3. CONTACT THE BILLING DEPARTMENT
   - Ask: "Was the ${providers[0]} in-network with my insurance?"
   - If not: "I did not consent to out-of-network care"

4. DISPUTE THE BALANCE
   - Use the dispute letter we've prepared
   - Cite the No Surprises Act

5. FILE A COMPLAINT IF THEY DON'T COMPLY
   - CMS: 1-800-985-3059
   - Your state insurance commissioner
`.trim();
}

// ============================================================================
// STATE LAW CHECK
// ============================================================================

function checkStateLaws(
  bill: BillWithDetails,
  supportingFacts: string[]
): BalanceBillingResult {
  const state = bill.user.state;

  if (!state || !STATE_BALANCE_BILLING_LAWS[state]) {
    return {
      violation: false,
      violationType: null,
      disputeAmount: null,
      applicableLaw: 'No Surprises Act (federal)',
      notes: 'Your state does not have additional balance billing protections beyond the federal No Surprises Act.',
      recommendation: 'Federal protections under the No Surprises Act still apply.',
      supportingFacts,
    };
  }

  const stateLaw = STATE_BALANCE_BILLING_LAWS[state];
  supportingFacts.push(`${state} has comprehensive balance billing protections`);

  if (stateLaw.hasComprehensiveLaw) {
    return {
      violation: false, // Can't determine violation without more info
      violationType: null,
      disputeAmount: null,
      applicableLaw: `No Surprises Act + ${state} state law`,
      notes: `${stateLaw.notes}\n\nYour state provides additional protections that may exceed federal law.`,
      recommendation: `Check if ${state} state law provides additional protections for your situation. Contact your state insurance commissioner for guidance.`,
      supportingFacts,
    };
  }

  return {
    violation: false,
    violationType: null,
    disputeAmount: null,
    applicableLaw: 'No Surprises Act',
    notes: 'Federal balance billing protections apply.',
    recommendation: 'Review your bill under federal No Surprises Act protections.',
    supportingFacts,
  };
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export function getStateLawInfo(state: string): typeof STATE_BALANCE_BILLING_LAWS[string] | null {
  return STATE_BALANCE_BILLING_LAWS[state] || null;
}

export function isNoSurprisesActApplicable(params: {
  hasInsurance: boolean;
  isEmergency: boolean;
  facilityInNetwork: boolean;
  providerInNetwork: boolean;
}): boolean {
  const { hasInsurance, isEmergency, facilityInNetwork, providerInNetwork } = params;

  if (!hasInsurance) return false;

  // Emergency services - always protected
  if (isEmergency) return true;

  // Non-emergency: protected if facility in-network but provider out-of-network
  if (facilityInNetwork && !providerInNetwork) return true;

  return false;
}
