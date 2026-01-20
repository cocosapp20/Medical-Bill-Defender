// Medical Bill Defender - Analysis Engine Service
// Main orchestrator for the 5-filter bill analysis

// Using prisma stub until database is set up
import { prisma } from './prisma-stub';

// Use local types instead of @prisma/client for build compatibility
import { Bill, BillLineItem, Analysis, User, BillWithDetails } from './types';

import { checkCharityEligibility, CharityResult } from './filters/charity';
import { comparePrices, PriceComparisonResult } from './filters/pricing';
import { detectCodingErrors, CodingError } from './filters/coding';
import { checkBalanceBilling, BalanceBillingResult } from './filters/balance-billing';
import { calculateSettlementStrategy, SettlementResult } from './filters/settlement';
import { generateAnalysisReport } from './report-generator';

// ============================================================================
// TYPES
// ============================================================================

export interface AnalysisInput {
  billId: string;
  userId: string;
}

export interface AnalysisResult {
  charityEligibility: CharityResult;
  priceComparison: PriceComparisonResult;
  codingErrors: CodingError[];
  balanceBilling: BalanceBillingResult;
  settlementStrategy: SettlementResult;
  summary: AnalysisSummary;
}

export interface AnalysisSummary {
  totalIssuesFound: number;
  potentialSavingsLow: number;
  potentialSavingsHigh: number;
  primaryRecommendation: string;
  confidenceScore: number;
}

// Re-export BillWithDetails from types
export type { BillWithDetails } from './types';

// ============================================================================
// MAIN ANALYSIS FUNCTION
// ============================================================================

export async function analyzeBill(input: AnalysisInput): Promise<AnalysisResult> {
  const startTime = Date.now();

  // 1. Fetch bill with all related data
  const bill = await fetchBillWithDetails(input.billId);

  if (!bill) {
    throw new Error(`Bill not found: ${input.billId}`);
  }

  // 2. Update status to analyzing
  await prisma.bill.update({
    where: { id: input.billId },
    data: { status: 'analyzing' },
  });

  try {
    // 3. Run all 5 filters in parallel for speed
    const [
      charityResult,
      priceResult,
      codingResult,
      balanceBillingResult,
    ] = await Promise.all([
      checkCharityEligibility(bill),
      comparePrices(bill),
      detectCodingErrors(bill),
      checkBalanceBilling(bill),
    ]);

    // 4. Calculate settlement strategy based on all findings
    const settlementResult = calculateSettlementStrategy(bill, {
      charity: charityResult,
      pricing: priceResult,
      coding: codingResult,
      balanceBilling: balanceBillingResult,
    });

    // 5. Generate summary
    const summary = generateSummary({
      charity: charityResult,
      pricing: priceResult,
      coding: codingResult,
      balanceBilling: balanceBillingResult,
      settlement: settlementResult,
    });

    // 6. Save analysis to database
    const analysis = await saveAnalysis(bill.id, {
      charity: charityResult,
      pricing: priceResult,
      coding: codingResult,
      balanceBilling: balanceBillingResult,
      settlement: settlementResult,
      summary,
      processingTimeMs: Date.now() - startTime,
    });

    // 7. Update bill status
    await prisma.bill.update({
      where: { id: input.billId },
      data: { status: 'analysis_complete' },
    });

    // 8. Update line items with analysis flags
    await updateLineItemFlags(bill.lineItems, priceResult, codingResult);

    return {
      charityEligibility: charityResult,
      priceComparison: priceResult,
      codingErrors: codingResult,
      balanceBilling: balanceBillingResult,
      settlementStrategy: settlementResult,
      summary,
    };

  } catch (error) {
    // Update status to error
    await prisma.bill.update({
      where: { id: input.billId },
      data: { status: 'uploaded' }, // Reset to uploaded so user can retry
    });
    throw error;
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function fetchBillWithDetails(billId: string): Promise<BillWithDetails | null> {
  return prisma.bill.findUnique({
    where: { id: billId },
    include: {
      lineItems: true,
      user: true,
    },
  }) as Promise<BillWithDetails | null>;
}

function generateSummary(results: {
  charity: CharityResult;
  pricing: PriceComparisonResult;
  coding: CodingError[];
  balanceBilling: BalanceBillingResult;
  settlement: SettlementResult;
}): AnalysisSummary {
  const { charity, pricing, coding, balanceBilling, settlement } = results;

  // Count total issues
  let totalIssues = 0;
  if (charity.eligible) totalIssues++;
  totalIssues += pricing.flaggedItems.length;
  totalIssues += coding.length;
  if (balanceBilling.violation) totalIssues++;

  // Calculate savings range
  let savingsLow = 0;
  let savingsHigh = 0;

  // Charity savings (if eligible)
  if (charity.eligible && charity.potentialSavings) {
    savingsHigh += charity.potentialSavings;
    savingsLow += charity.potentialSavings * 0.5; // Conservative estimate
  }

  // Price overcharge savings
  if (pricing.totalOvercharge) {
    savingsHigh += pricing.totalOvercharge;
    savingsLow += pricing.totalOvercharge * 0.3; // Hospitals often settle at 30-50%
  }

  // Balance billing (full amount if violation)
  if (balanceBilling.violation && balanceBilling.disputeAmount) {
    savingsHigh += balanceBilling.disputeAmount;
    savingsLow += balanceBilling.disputeAmount; // Should be 100% eliminated
  }

  // Determine primary recommendation
  let primaryRecommendation = 'Review the identified issues and send a dispute letter.';

  if (charity.eligible && charity.discountPercentage && charity.discountPercentage >= 75) {
    primaryRecommendation = 'Apply for charity care - you may qualify for 75-100% discount.';
  } else if (balanceBilling.violation) {
    primaryRecommendation = 'Dispute balance billing - this may be illegal under the No Surprises Act.';
  } else if (pricing.flaggedItems.length > 0) {
    primaryRecommendation = 'Dispute overcharges - multiple items are priced above fair market rate.';
  } else if (coding.length > 0) {
    primaryRecommendation = 'Request coding review - potential billing errors detected.';
  } else if (totalIssues === 0) {
    primaryRecommendation = 'No major issues found. Consider negotiating a cash discount or payment plan.';
  }

  // Calculate confidence score (0-100)
  const confidenceScore = calculateConfidenceScore(results);

  return {
    totalIssuesFound: totalIssues,
    potentialSavingsLow: Math.round(savingsLow),
    potentialSavingsHigh: Math.round(savingsHigh),
    primaryRecommendation,
    confidenceScore,
  };
}

function calculateConfidenceScore(results: {
  charity: CharityResult;
  pricing: PriceComparisonResult;
  coding: CodingError[];
  balanceBilling: BalanceBillingResult;
}): number {
  let score = 70; // Base score

  // Increase confidence if we have good data
  if (results.pricing.benchmarksFound > 0) {
    score += Math.min(15, results.pricing.benchmarksFound * 3);
  }

  // Decrease if charity eligibility is uncertain
  if (results.charity.eligible && !results.charity.confirmedIncome) {
    score -= 10;
  }

  // High confidence for balance billing (binary check)
  if (results.balanceBilling.violation) {
    score += 10;
  }

  return Math.min(100, Math.max(0, score));
}

async function saveAnalysis(
  billId: string,
  results: {
    charity: CharityResult;
    pricing: PriceComparisonResult;
    coding: CodingError[];
    balanceBilling: BalanceBillingResult;
    settlement: SettlementResult;
    summary: AnalysisSummary;
    processingTimeMs: number;
  }
): Promise<Analysis> {
  const { charity, pricing, coding, balanceBilling, settlement, summary, processingTimeMs } = results;

  return prisma.analysis.create({
    data: {
      billId,

      // Summary
      potentialSavingsLow: summary.potentialSavingsLow,
      potentialSavingsHigh: summary.potentialSavingsHigh,
      issuesFound: summary.totalIssuesFound,

      // Charity
      charityEligible: charity.eligible,
      charityFplPercentage: charity.fplPercentage,
      charityDiscountPercentage: charity.discountPercentage,
      charityPotentialSavings: charity.potentialSavings,
      charityNotes: charity.notes,
      charityPolicyUrl: charity.policyUrl,

      // Pricing
      priceIssuesFound: pricing.flaggedItems.length,
      priceTotalOvercharge: pricing.totalOvercharge,
      priceNotes: pricing.notes,

      // Coding
      codingErrorsFound: coding.length,
      codingErrorTypes: JSON.stringify(coding.map(e => e.type)),
      codingNotes: coding.map(e => e.description).join('\n'),

      // Balance Billing
      balanceBillingViolation: balanceBilling.violation,
      balanceBillingAmount: balanceBilling.disputeAmount,
      balanceBillingNotes: balanceBilling.notes,

      // Settlement
      recommendedOffer: settlement.recommendedOffer,
      settlementStrategy: settlement.strategy,
      settlementNotes: settlement.notes,

      // Meta
      processingTimeMs,
      completedAt: new Date(),
    },
  });
}

async function updateLineItemFlags(
  lineItems: BillLineItem[],
  pricing: PriceComparisonResult,
  coding: CodingError[]
): Promise<void> {
  const updates = lineItems.map(async (item) => {
    const priceFlag = pricing.flaggedItems.find(f => f.lineItemId === item.id);
    const codingFlag = coding.find(c => c.lineItemId === item.id);

    if (priceFlag || codingFlag) {
      await prisma.billLineItem.update({
        where: { id: item.id },
        data: {
          flagOverpriced: !!priceFlag,
          fairPrice: priceFlag?.fairPrice,
          medicareRate: priceFlag?.medicareRate,
          markupPercentage: priceFlag?.markupPercentage,
          flagCodingError: !!codingFlag,
          flagUnbundled: codingFlag?.type === 'unbundling',
          flagDuplicate: codingFlag?.type === 'duplicate',
          analysisNotes: [
            priceFlag?.notes,
            codingFlag?.description,
          ].filter(Boolean).join('\n'),
        },
      });
    }
  });

  await Promise.all(updates);
}

// ============================================================================
// EXPORTS
// ============================================================================

export { checkCharityEligibility } from './filters/charity';
export { comparePrices } from './filters/pricing';
export { detectCodingErrors } from './filters/coding';
export { checkBalanceBilling } from './filters/balance-billing';
export { calculateSettlementStrategy } from './filters/settlement';
