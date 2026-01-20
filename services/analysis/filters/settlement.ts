// Medical Bill Defender - Settlement Strategy Calculator
// Recommends optimal negotiation approach based on analysis findings

import { BillWithDetails } from '../index';
import { CharityResult } from './charity';
import { PriceComparisonResult } from './pricing';
import { CodingError } from './coding';
import { BalanceBillingResult } from './balance-billing';

// ============================================================================
// TYPES
// ============================================================================

export interface SettlementResult {
  strategy: SettlementStrategy;
  recommendedOffer: number | null;
  offerPercentage: number | null;
  negotiationScript: string;
  notes: string;
  priority: SettlementPriority[];
  timeline: string;
}

export type SettlementStrategy =
  | 'charity_first'           // Apply for charity care before anything else
  | 'dispute_errors'          // Focus on coding/billing errors
  | 'negotiate_price'         // Negotiate down the price
  | 'balance_billing_dispute' // Dispute illegal balance billing
  | 'lump_sum_offer'          // Make a cash settlement offer
  | 'payment_plan'            // Negotiate a payment plan
  | 'combination';            // Multiple approaches

export interface SettlementPriority {
  action: string;
  reason: string;
  potentialSavings: number | null;
  timeframe: string;
}

interface AnalysisFindings {
  charity: CharityResult;
  pricing: PriceComparisonResult;
  coding: CodingError[];
  balanceBilling: BalanceBillingResult;
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export function calculateSettlementStrategy(
  bill: BillWithDetails,
  findings: AnalysisFindings
): SettlementResult {
  const { charity, pricing, coding, balanceBilling } = findings;
  const totalBilled = bill.totalBilled ? Number(bill.totalBilled) : 0;

  // Determine priority order of actions
  const priorities: SettlementPriority[] = [];

  // 1. Balance billing violations take absolute precedence
  if (balanceBilling.violation) {
    priorities.push({
      action: 'Dispute balance billing under No Surprises Act',
      reason: 'Federal law prohibits this billing practice',
      potentialSavings: balanceBilling.disputeAmount,
      timeframe: '2-4 weeks',
    });
  }

  // 2. Charity care is next (if eligible for significant discount)
  if (charity.eligible && charity.discountPercentage && charity.discountPercentage >= 50) {
    priorities.push({
      action: 'Apply for Financial Assistance (Charity Care)',
      reason: `You may qualify for ${charity.discountPercentage}% discount based on income`,
      potentialSavings: charity.potentialSavings,
      timeframe: '2-6 weeks',
    });
  }

  // 3. Coding errors
  if (coding.length > 0) {
    const codingSavings = coding.reduce((sum, e) => sum + e.potentialSavings, 0);
    priorities.push({
      action: 'Request billing review for coding errors',
      reason: `Found ${coding.length} potential coding error(s)`,
      potentialSavings: codingSavings,
      timeframe: '2-4 weeks',
    });
  }

  // 4. Price overcharges
  if (pricing.flaggedItems.length > 0) {
    priorities.push({
      action: 'Dispute excessive pricing',
      reason: `${pricing.flaggedItems.length} item(s) priced above fair market rate`,
      potentialSavings: pricing.totalOvercharge,
      timeframe: '2-4 weeks',
    });
  }

  // 5. If no specific issues, recommend lump sum negotiation
  if (priorities.length === 0) {
    priorities.push({
      action: 'Negotiate a reduced lump sum payment',
      reason: 'Hospitals often accept reduced payment for immediate cash settlement',
      potentialSavings: totalBilled * 0.3, // Typical 30% discount for cash
      timeframe: '1-2 weeks',
    });
  }

  // Determine primary strategy
  const strategy = determineStrategy(findings);

  // Calculate recommended offer
  const { recommendedOffer, offerPercentage } = calculateOffer(bill, findings, strategy);

  // Generate negotiation script
  const negotiationScript = generateNegotiationScript(bill, findings, strategy, recommendedOffer);

  // Generate notes
  const notes = generateStrategyNotes(strategy, findings, priorities);

  // Determine timeline
  const timeline = generateTimeline(strategy, priorities);

  return {
    strategy,
    recommendedOffer,
    offerPercentage,
    negotiationScript,
    notes,
    priority: priorities,
    timeline,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function determineStrategy(findings: AnalysisFindings): SettlementStrategy {
  const { charity, pricing, coding, balanceBilling } = findings;

  // Single dominant issue
  if (balanceBilling.violation) {
    return 'balance_billing_dispute';
  }

  if (charity.eligible && charity.discountPercentage && charity.discountPercentage >= 75) {
    return 'charity_first';
  }

  // Multiple issues
  const hasMultipleIssues = (
    (charity.eligible ? 1 : 0) +
    (pricing.flaggedItems.length > 0 ? 1 : 0) +
    (coding.length > 0 ? 1 : 0)
  ) >= 2;

  if (hasMultipleIssues) {
    return 'combination';
  }

  // Single issue type
  if (coding.length > 0) {
    return 'dispute_errors';
  }

  if (pricing.flaggedItems.length > 0) {
    return 'negotiate_price';
  }

  if (charity.eligible) {
    return 'charity_first';
  }

  // Default to lump sum negotiation
  return 'lump_sum_offer';
}

function calculateOffer(
  bill: BillWithDetails,
  findings: AnalysisFindings,
  strategy: SettlementStrategy
): { recommendedOffer: number | null; offerPercentage: number | null } {
  const totalBilled = bill.totalBilled ? Number(bill.totalBilled) : 0;

  if (totalBilled === 0) {
    return { recommendedOffer: null, offerPercentage: null };
  }

  const { charity, pricing, balanceBilling } = findings;

  // Balance billing - should pay in-network cost-sharing only
  if (strategy === 'balance_billing_dispute') {
    // This would ideally use actual in-network rates
    // For now, estimate at 30-40% of billed
    const offer = totalBilled * 0.35;
    return {
      recommendedOffer: Math.round(offer),
      offerPercentage: 35,
    };
  }

  // Charity care - depends on discount percentage
  if (strategy === 'charity_first' && charity.discountPercentage) {
    const offer = totalBilled * (1 - charity.discountPercentage / 100);
    return {
      recommendedOffer: Math.round(offer),
      offerPercentage: Math.round(100 - charity.discountPercentage),
    };
  }

  // Price negotiation - base on fair price analysis
  if (strategy === 'negotiate_price' || strategy === 'combination') {
    // Start with fair price total if available
    if (pricing.totalFairPrice > 0) {
      const offer = pricing.totalFairPrice * 1.1; // Add 10% buffer for negotiation
      return {
        recommendedOffer: Math.round(offer),
        offerPercentage: Math.round((offer / totalBilled) * 100),
      };
    }
  }

  // Lump sum - standard cash discount
  if (strategy === 'lump_sum_offer') {
    // Hospitals typically accept 40-60% of billed charges for immediate cash payment
    const offer = totalBilled * 0.45;
    return {
      recommendedOffer: Math.round(offer),
      offerPercentage: 45,
    };
  }

  // Default: aim for 50% reduction
  return {
    recommendedOffer: Math.round(totalBilled * 0.5),
    offerPercentage: 50,
  };
}

function generateNegotiationScript(
  bill: BillWithDetails,
  findings: AnalysisFindings,
  strategy: SettlementStrategy,
  recommendedOffer: number | null
): string {
  const hospitalName = bill.hospitalName || 'the hospital';
  const totalBilled = bill.totalBilled ? Number(bill.totalBilled) : 0;
  const offerAmount = recommendedOffer ? `$${recommendedOffer.toLocaleString()}` : 'a reduced amount';

  const scripts: Record<SettlementStrategy, string> = {
    charity_first: `
PHONE SCRIPT FOR FINANCIAL ASSISTANCE:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I recently received a bill for $${totalBilled.toLocaleString()} and I'm having difficulty paying this amount.

I'd like to apply for your Financial Assistance Program. Based on my household income, I believe I may qualify for assistance under your hospital's charity care policy.

Can you please:
1. Send me the Financial Assistance application
2. Tell me what documentation I need to provide
3. Let me know if I should avoid making payments while the application is pending

I understand that under IRS 501(r) regulations, nonprofit hospitals are required to offer financial assistance to qualifying patients. Thank you for your help."
`.trim(),

    balance_billing_dispute: `
PHONE SCRIPT FOR BALANCE BILLING DISPUTE:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I received a bill for $${totalBilled.toLocaleString()}, but I believe this may violate the No Surprises Act.

[If Emergency]: I received emergency services, and under federal law, I cannot be balance billed beyond my in-network cost-sharing amount.

[If Ancillary Provider]: I went to an in-network facility but received services from an out-of-network provider without my advance consent.

Under the No Surprises Act effective January 1, 2022, I should only be responsible for my in-network cost-sharing amount.

Can you please:
1. Confirm whether the No Surprises Act applies to this bill
2. Adjust the bill to reflect only my in-network cost-sharing
3. Provide me with a corrected statement

If this cannot be resolved, I will file a complaint with CMS and my state insurance commissioner. Thank you."
`.trim(),

    dispute_errors: `
PHONE SCRIPT FOR CODING ERROR DISPUTE:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I've reviewed my itemized bill and identified some potential coding issues that I'd like to discuss.

Specifically:
${findings.coding.slice(0, 3).map(e => `- ${e.cptCode}: ${e.type} concern`).join('\n')}

I'm requesting a billing review to verify these charges are correct.

Can you please:
1. Have your coding department review these items
2. Provide documentation justifying these charges
3. Adjust the bill if errors are confirmed

I'd like this resolved within 30 days. Thank you for your help."
`.trim(),

    negotiate_price: `
PHONE SCRIPT FOR PRICE NEGOTIATION:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I received a bill for $${totalBilled.toLocaleString()}, and I'd like to discuss the charges.

I've done some research and found that several items on my bill are priced significantly above fair market rates. For example:
${findings.pricing.flaggedItems.slice(0, 2).map(i => `- ${i.description}: Billed $${i.billedAmount}, fair price approximately $${i.fairPrice}`).join('\n')}

I'd like to negotiate a fair price for these services.

I'm prepared to pay ${offerAmount} today to settle this account. This amount is based on fair market pricing for these services.

Can we work together to resolve this? I'm trying to be a responsible patient, but I also need the charges to be reasonable."
`.trim(),

    lump_sum_offer: `
PHONE SCRIPT FOR LUMP SUM SETTLEMENT:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I received a bill for $${totalBilled.toLocaleString()}. I'm not able to pay this full amount, but I am prepared to make a settlement offer.

I can pay ${offerAmount} as a lump sum today to settle this account in full. This would be an immediate payment via [credit card/check/electronic transfer].

I understand hospitals often accept reduced payments for immediate settlement rather than pursuing collections. This offer represents approximately ${recommendedOffer ? Math.round((recommendedOffer / totalBilled) * 100) : 50}% of the billed amount.

Can I speak with someone who has authority to approve this settlement? I'd like to resolve this today if possible."
`.trim(),

    payment_plan: `
PHONE SCRIPT FOR PAYMENT PLAN:

"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I received a bill for $${totalBilled.toLocaleString()}. I'm committed to paying this bill, but I need to set up a payment plan.

Based on my budget, I can afford approximately $[MONTHLY AMOUNT] per month.

Can you please:
1. Set up a monthly payment plan
2. Confirm there will be no interest charges
3. Ensure this account won't be sent to collections while I'm making payments

I'd also like to discuss whether you can reduce the total balance in exchange for setting up automatic payments."
`.trim(),

    combination: `
RECOMMENDED APPROACH (MULTIPLE ISSUES):

You have several valid reasons to dispute this bill. Here's the recommended order:

1. FIRST - Apply for Financial Assistance
   Submit the charity care application immediately. This could reduce or eliminate your bill.

2. SECOND - Dispute Specific Errors
   While the charity application is pending, send a written dispute for:
${findings.coding.length > 0 ? `   - Coding errors found\n` : ''}${findings.pricing.flaggedItems.length > 0 ? `   - Price overcharges\n` : ''}

3. THIRD - Negotiate Remaining Balance
   If not fully resolved, negotiate a lump sum payment of ${offerAmount}.

PHONE SCRIPT:
"Hello, I'm calling about account #[YOUR ACCOUNT NUMBER].

I have several concerns about this bill:
1. I may qualify for Financial Assistance based on my income
2. I've identified potential billing errors that need review
3. Several charges appear to exceed fair market rates

I'd like to start by applying for Financial Assistance. While that's being processed, I'd also like to submit a formal dispute for the specific billing issues I've identified.

Can you help me start both processes today?"
`.trim(),
  };

  return scripts[strategy] || scripts.lump_sum_offer;
}

function generateStrategyNotes(
  strategy: SettlementStrategy,
  findings: AnalysisFindings,
  priorities: SettlementPriority[]
): string {
  const lines: string[] = [];

  const strategyNames: Record<SettlementStrategy, string> = {
    charity_first: 'Apply for Charity Care First',
    balance_billing_dispute: 'Dispute Balance Billing Violation',
    dispute_errors: 'Dispute Billing Errors',
    negotiate_price: 'Negotiate Price Down',
    lump_sum_offer: 'Offer Lump Sum Settlement',
    payment_plan: 'Negotiate Payment Plan',
    combination: 'Combined Approach',
  };

  lines.push(`RECOMMENDED STRATEGY: ${strategyNames[strategy]}`);
  lines.push('');

  lines.push('PRIORITY ORDER:');
  priorities.forEach((p, i) => {
    lines.push(`${i + 1}. ${p.action}`);
    lines.push(`   Reason: ${p.reason}`);
    if (p.potentialSavings) {
      lines.push(`   Potential savings: $${p.potentialSavings.toLocaleString()}`);
    }
    lines.push(`   Timeframe: ${p.timeframe}`);
    lines.push('');
  });

  lines.push('KEY TIPS:');
  lines.push('• Always communicate in writing (email or certified mail) for disputes');
  lines.push('• Keep copies of all correspondence');
  lines.push('• Note the name and title of anyone you speak with');
  lines.push('• Set clear deadlines (30 days is standard)');
  lines.push('• Do not admit you owe the full amount');

  return lines.join('\n');
}

function generateTimeline(
  strategy: SettlementStrategy,
  priorities: SettlementPriority[]
): string {
  const lines: string[] = [];

  lines.push('SUGGESTED TIMELINE:');
  lines.push('');

  if (strategy === 'charity_first' || strategy === 'combination') {
    lines.push('WEEK 1:');
    lines.push('• Request Financial Assistance application');
    lines.push('• Gather income documentation');
    lines.push('• Send dispute letter for any billing errors');
    lines.push('');
    lines.push('WEEK 2-3:');
    lines.push('• Submit completed FA application');
    lines.push('• Follow up on dispute letter');
    lines.push('');
    lines.push('WEEK 4-6:');
    lines.push('• FA decision expected');
    lines.push('• Negotiate remaining balance if needed');
  } else if (strategy === 'balance_billing_dispute') {
    lines.push('WEEK 1:');
    lines.push('• Send dispute letter citing No Surprises Act');
    lines.push('• Contact insurance company');
    lines.push('');
    lines.push('WEEK 2-3:');
    lines.push('• Follow up on dispute');
    lines.push('• File complaint with CMS if not resolved');
    lines.push('');
    lines.push('WEEK 4:');
    lines.push('• Resolution expected');
  } else {
    lines.push('WEEK 1:');
    lines.push('• Send dispute/negotiation letter');
    lines.push('• Call to follow up');
    lines.push('');
    lines.push('WEEK 2-4:');
    lines.push('• Negotiate final amount');
    lines.push('• Get settlement agreement in writing');
    lines.push('• Make payment');
  }

  return lines.join('\n');
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export function getSettlementStrategyName(strategy: SettlementStrategy): string {
  const names: Record<SettlementStrategy, string> = {
    charity_first: 'Apply for Charity Care',
    balance_billing_dispute: 'Dispute Balance Billing',
    dispute_errors: 'Dispute Billing Errors',
    negotiate_price: 'Negotiate Price',
    lump_sum_offer: 'Lump Sum Settlement',
    payment_plan: 'Payment Plan',
    combination: 'Combined Approach',
  };
  return names[strategy];
}
