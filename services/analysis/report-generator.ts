// Medical Bill Defender - Analysis Report Generator
// Generates human-readable reports from analysis results

import { AnalysisResult, AnalysisSummary } from './index';

// ============================================================================
// TYPES
// ============================================================================

export interface AnalysisReport {
  title: string;
  subtitle: string;
  generatedAt: Date;
  summary: ReportSummary;
  sections: ReportSection[];
  recommendations: Recommendation[];
  nextSteps: string[];
}

export interface ReportSummary {
  totalIssuesFound: number;
  potentialSavingsRange: string;
  confidenceScore: number;
  primaryAction: string;
}

export interface ReportSection {
  id: string;
  title: string;
  icon: string;
  status: 'success' | 'warning' | 'error' | 'info';
  summary: string;
  details: string[];
  actionRequired: boolean;
}

export interface Recommendation {
  priority: number;
  action: string;
  reason: string;
  potentialSavings: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  timeframe: string;
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export function generateAnalysisReport(
  results: AnalysisResult,
  billInfo: { hospitalName: string; totalBilled: number; dateOfService?: Date }
): AnalysisReport {
  const { charityEligibility, priceComparison, codingErrors, balanceBilling, summary } = results;

  // Build sections
  const sections: ReportSection[] = [];

  // 1. Charity Care Section
  sections.push(buildCharitySection(charityEligibility));

  // 2. Price Comparison Section
  sections.push(buildPriceSection(priceComparison, billInfo.totalBilled));

  // 3. Coding Errors Section
  sections.push(buildCodingSection(codingErrors));

  // 4. Balance Billing Section
  sections.push(buildBalanceBillingSection(balanceBilling));

  // Build recommendations
  const recommendations = buildRecommendations(results, billInfo.totalBilled);

  // Build next steps
  const nextSteps = buildNextSteps(results);

  return {
    title: `Bill Analysis Report`,
    subtitle: `${billInfo.hospitalName} - ${billInfo.dateOfService?.toLocaleDateString() || 'Recent Visit'}`,
    generatedAt: new Date(),
    summary: {
      totalIssuesFound: summary.totalIssuesFound,
      potentialSavingsRange: formatSavingsRange(summary.potentialSavingsLow, summary.potentialSavingsHigh),
      confidenceScore: summary.confidenceScore,
      primaryAction: summary.primaryRecommendation,
    },
    sections,
    recommendations,
    nextSteps,
  };
}

// ============================================================================
// SECTION BUILDERS
// ============================================================================

function buildCharitySection(charity: AnalysisResult['charityEligibility']): ReportSection {
  if (!charity.hospitalIsNonprofit) {
    return {
      id: 'charity',
      title: 'Charity Care Eligibility',
      icon: '🏥',
      status: 'info',
      summary: 'Not applicable - this is not a nonprofit hospital',
      details: [
        'Charity care requirements under IRS 501(r) only apply to nonprofit hospitals.',
        'You may still be able to negotiate a discount or payment plan.',
      ],
      actionRequired: false,
    };
  }

  if (charity.eligible) {
    return {
      id: 'charity',
      title: 'Charity Care Eligibility',
      icon: '✅',
      status: 'success',
      summary: `You likely qualify for ${charity.discountPercentage}% financial assistance`,
      details: [
        `Your estimated income is ${charity.fplPercentage}% of the Federal Poverty Level.`,
        `Based on the hospital's policy, you may qualify for ${charity.discountPercentage}% discount.`,
        charity.potentialSavings
          ? `Potential savings: $${charity.potentialSavings.toLocaleString()}`
          : '',
        'Nonprofit hospitals are legally required to offer financial assistance to eligible patients.',
      ].filter(Boolean),
      actionRequired: true,
    };
  }

  return {
    id: 'charity',
    title: 'Charity Care Eligibility',
    icon: '📋',
    status: 'info',
    summary: 'You may not automatically qualify, but exceptions are possible',
    details: [
      `Your estimated income is ${charity.fplPercentage}% of the Federal Poverty Level.`,
      'This is above the typical automatic qualification threshold.',
      'However, many hospitals offer hardship exceptions based on total medical expenses.',
      'We recommend applying anyway - it costs nothing and hospitals often make exceptions.',
    ],
    actionRequired: false,
  };
}

function buildPriceSection(
  pricing: AnalysisResult['priceComparison'],
  totalBilled: number
): ReportSection {
  if (pricing.flaggedItems.length === 0) {
    return {
      id: 'pricing',
      title: 'Price Analysis',
      icon: '💰',
      status: 'success',
      summary: 'No significant overcharges detected',
      details: [
        `Analyzed ${pricing.benchmarksFound} items with available benchmark data.`,
        'All charges appear to be within reasonable range of fair market prices.',
        pricing.benchmarksNotFound.length > 0
          ? `Note: ${pricing.benchmarksNotFound.length} items could not be analyzed (no benchmark data).`
          : '',
      ].filter(Boolean),
      actionRequired: false,
    };
  }

  const severity = pricing.flaggedItems.some(f => f.severity === 'extreme')
    ? 'error'
    : pricing.flaggedItems.some(f => f.severity === 'high')
    ? 'warning'
    : 'warning';

  const topItems = pricing.flaggedItems.slice(0, 5);

  return {
    id: 'pricing',
    title: 'Price Analysis',
    icon: '⚠️',
    status: severity,
    summary: `Found ${pricing.flaggedItems.length} items priced above fair market rate`,
    details: [
      `Total potential overcharge: $${pricing.totalOvercharge.toLocaleString()} (${Math.round((pricing.totalOvercharge / totalBilled) * 100)}% of bill)`,
      '',
      'Top overcharges:',
      ...topItems.map(
        item =>
          `• ${item.description}: $${item.billedAmount.toLocaleString()} billed vs $${item.fairPrice.toLocaleString()} fair price (${item.markupPercentage}% markup)`
      ),
    ],
    actionRequired: true,
  };
}

function buildCodingSection(coding: AnalysisResult['codingErrors']): ReportSection {
  if (coding.length === 0) {
    return {
      id: 'coding',
      title: 'Coding Review',
      icon: '🔍',
      status: 'success',
      summary: 'No obvious coding errors detected',
      details: [
        'We checked for common billing errors including unbundling, duplicates, and upcoding.',
        'No issues were automatically detected.',
        'Note: Some coding errors require medical records review to identify.',
      ],
      actionRequired: false,
    };
  }

  const totalSavings = coding.reduce((sum, e) => sum + e.potentialSavings, 0);
  const errorTypes = [...new Set(coding.map(e => e.type))];

  return {
    id: 'coding',
    title: 'Coding Review',
    icon: '⚠️',
    status: 'warning',
    summary: `Found ${coding.length} potential coding issue(s)`,
    details: [
      `Error types found: ${errorTypes.map(formatErrorType).join(', ')}`,
      `Potential savings: $${totalSavings.toLocaleString()}`,
      '',
      'Issues identified:',
      ...coding.slice(0, 3).map(e => `• ${formatErrorType(e.type)}: ${e.description.split('.')[0]}`),
    ],
    actionRequired: true,
  };
}

function buildBalanceBillingSection(
  balanceBilling: AnalysisResult['balanceBilling']
): ReportSection {
  if (!balanceBilling.violation) {
    return {
      id: 'balance-billing',
      title: 'Balance Billing Check',
      icon: '📜',
      status: 'success',
      summary: 'No balance billing violations detected',
      details: [
        'We checked for potential No Surprises Act violations.',
        'Based on the information provided, this bill does not appear to violate balance billing protections.',
        'If you received care from an out-of-network provider without consent, contact us for further review.',
      ],
      actionRequired: false,
    };
  }

  return {
    id: 'balance-billing',
    title: 'Balance Billing Check',
    icon: '🚨',
    status: 'error',
    summary: 'Potential No Surprises Act violation detected',
    details: [
      `Violation type: ${formatViolationType(balanceBilling.violationType!)}`,
      balanceBilling.disputeAmount
        ? `Disputed amount: $${balanceBilling.disputeAmount.toLocaleString()}`
        : '',
      '',
      'Under federal law, you may be protected from this charge.',
      'This is a high-priority dispute that should be addressed immediately.',
      '',
      'Supporting facts:',
      ...balanceBilling.supportingFacts.map(f => `• ${f}`),
    ].filter(Boolean),
    actionRequired: true,
  };
}

// ============================================================================
// RECOMMENDATIONS BUILDER
// ============================================================================

function buildRecommendations(
  results: AnalysisResult,
  totalBilled: number
): Recommendation[] {
  const recommendations: Recommendation[] = [];
  let priority = 1;

  const { charityEligibility, priceComparison, codingErrors, balanceBilling, settlementStrategy } = results;

  // Balance billing is always highest priority
  if (balanceBilling.violation) {
    recommendations.push({
      priority: priority++,
      action: 'Dispute balance billing under No Surprises Act',
      reason: 'This may be illegal under federal law',
      potentialSavings: balanceBilling.disputeAmount
        ? `$${balanceBilling.disputeAmount.toLocaleString()}`
        : 'Potentially entire balance',
      difficulty: 'medium',
      timeframe: '2-4 weeks',
    });
  }

  // Charity care (if highly eligible)
  if (charityEligibility.eligible && charityEligibility.discountPercentage && charityEligibility.discountPercentage >= 50) {
    recommendations.push({
      priority: priority++,
      action: 'Apply for Financial Assistance (Charity Care)',
      reason: `You may qualify for ${charityEligibility.discountPercentage}% discount`,
      potentialSavings: charityEligibility.potentialSavings
        ? `$${charityEligibility.potentialSavings.toLocaleString()}`
        : null,
      difficulty: 'easy',
      timeframe: '2-6 weeks',
    });
  }

  // Coding errors
  if (codingErrors.length > 0) {
    const codingSavings = codingErrors.reduce((sum, e) => sum + e.potentialSavings, 0);
    recommendations.push({
      priority: priority++,
      action: 'Request billing department review for coding errors',
      reason: `Found ${codingErrors.length} potential error(s)`,
      potentialSavings: `$${codingSavings.toLocaleString()}`,
      difficulty: 'medium',
      timeframe: '2-4 weeks',
    });
  }

  // Price negotiation
  if (priceComparison.flaggedItems.length > 0) {
    recommendations.push({
      priority: priority++,
      action: 'Dispute excessive pricing',
      reason: `${priceComparison.flaggedItems.length} items priced above fair market`,
      potentialSavings: `$${priceComparison.totalOvercharge.toLocaleString()}`,
      difficulty: 'medium',
      timeframe: '2-4 weeks',
    });
  }

  // Always offer lump sum as fallback
  if (settlementStrategy.recommendedOffer) {
    recommendations.push({
      priority: priority++,
      action: 'Negotiate a lump sum settlement',
      reason: 'Hospitals often accept reduced payment for immediate cash',
      potentialSavings: `$${(totalBilled - settlementStrategy.recommendedOffer).toLocaleString()}`,
      difficulty: 'easy',
      timeframe: '1-2 weeks',
    });
  }

  return recommendations;
}

// ============================================================================
// NEXT STEPS BUILDER
// ============================================================================

function buildNextSteps(results: AnalysisResult): string[] {
  const steps: string[] = [];

  steps.push('📝 Review your analysis report carefully');
  steps.push('📄 Download your customized dispute letter');
  steps.push('✉️ Send the letter to the hospital (email or certified mail)');
  steps.push('📅 Mark your calendar: expect a response in 2-4 weeks');
  steps.push('📞 Call to follow up if no response after 2 weeks');
  steps.push('📊 Log updates in your dashboard so we can help you track progress');

  if (results.balanceBilling.violation) {
    steps.push('⚠️ If not resolved in 30 days, file a complaint with CMS at cms.gov/nosurprises');
  }

  return steps;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function formatSavingsRange(low: number, high: number): string {
  if (low === high) {
    return `$${low.toLocaleString()}`;
  }
  if (low === 0) {
    return `Up to $${high.toLocaleString()}`;
  }
  return `$${low.toLocaleString()} - $${high.toLocaleString()}`;
}

function formatErrorType(type: string): string {
  const names: Record<string, string> = {
    unbundling: 'Unbundling',
    duplicate: 'Duplicate Charge',
    upcoding_suspected: 'Potential Upcoding',
    mutually_exclusive: 'Mutually Exclusive Codes',
    modifier_issue: 'Modifier Issue',
  };
  return names[type] || type;
}

function formatViolationType(type: string): string {
  const names: Record<string, string> = {
    out_of_network_at_in_network_facility: 'Out-of-Network Provider at In-Network Facility',
    emergency_services: 'Emergency Services Balance Billing',
    air_ambulance: 'Air Ambulance Balance Billing',
    ancillary_services: 'Ancillary Services (Anesthesia, Radiology, etc.)',
    state_law_violation: 'State Law Violation',
  };
  return names[type] || type;
}
