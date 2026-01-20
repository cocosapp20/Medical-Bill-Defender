// Medical Bill Defender - Price Comparison Filter
// Compares billed amounts against fair market prices and Medicare rates

// Using prisma stub until database is set up
import { prisma } from '../prisma-stub';
import { BillWithDetails, BillLineItem } from '../types';

// ============================================================================
// TYPES
// ============================================================================

export interface PriceComparisonResult {
  flaggedItems: PriceFlaggedItem[];
  totalBilled: number;
  totalFairPrice: number;
  totalOvercharge: number;
  overchargePercentage: number;
  benchmarksFound: number;
  benchmarksNotFound: string[]; // CPT codes without benchmark data
  notes: string;
}

export interface PriceFlaggedItem {
  lineItemId: string;
  cptCode: string;
  description: string;
  billedAmount: number;
  fairPrice: number;
  medicareRate: number | null;
  markupPercentage: number;
  overchargeAmount: number;
  severity: 'low' | 'medium' | 'high' | 'extreme';
  notes: string;
}

interface PriceBenchmark {
  cptCode: string;
  fairCashPrice: number;
  medicareRate: number | null;
  source: string;
}

// ============================================================================
// CONSTANTS
// ============================================================================

// Markup thresholds for flagging
const MARKUP_THRESHOLDS = {
  low: 150,      // 1.5x fair price
  medium: 250,   // 2.5x fair price
  high: 400,     // 4x fair price
  extreme: 600,  // 6x fair price - flag as extreme
};

// Only flag if overcharge exceeds this dollar amount
const MIN_OVERCHARGE_AMOUNT = 50;

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export async function comparePrices(bill: BillWithDetails): Promise<PriceComparisonResult> {
  const { lineItems } = bill;

  // Track results
  const flaggedItems: PriceFlaggedItem[] = [];
  let totalBilled = 0;
  let totalFairPrice = 0;
  let benchmarksFound = 0;
  const benchmarksNotFound: string[] = [];

  // Get hospital-specific prices if available
  const hospitalPrices = bill.hospitalCcn
    ? await getHospitalPrices(bill.hospitalCcn)
    : new Map<string, number>();

  // Analyze each line item
  for (const item of lineItems) {
    const billedAmount = Number(item.billedAmount);
    totalBilled += billedAmount;

    // Skip items without CPT codes
    if (!item.cptCode) {
      continue;
    }

    // Get benchmark price
    const benchmark = await getPriceBenchmark(
      item.cptCode,
      bill.user.state || 'TX',
      hospitalPrices
    );

    if (!benchmark) {
      benchmarksNotFound.push(item.cptCode);
      continue;
    }

    benchmarksFound++;
    totalFairPrice += benchmark.fairCashPrice;

    // Calculate markup
    const markupPercentage = ((billedAmount - benchmark.fairCashPrice) / benchmark.fairCashPrice) * 100;
    const overchargeAmount = billedAmount - benchmark.fairCashPrice;

    // Determine if this should be flagged
    if (markupPercentage >= MARKUP_THRESHOLDS.low && overchargeAmount >= MIN_OVERCHARGE_AMOUNT) {
      const severity = getSeverity(markupPercentage);

      flaggedItems.push({
        lineItemId: item.id,
        cptCode: item.cptCode,
        description: item.description || 'Unknown procedure',
        billedAmount,
        fairPrice: benchmark.fairCashPrice,
        medicareRate: benchmark.medicareRate,
        markupPercentage: Math.round(markupPercentage),
        overchargeAmount: Math.round(overchargeAmount),
        severity,
        notes: generateItemNotes(item, benchmark, markupPercentage),
      });
    }
  }

  // Sort flagged items by overcharge amount (highest first)
  flaggedItems.sort((a, b) => b.overchargeAmount - a.overchargeAmount);

  // Calculate totals
  const totalOvercharge = flaggedItems.reduce((sum, item) => sum + item.overchargeAmount, 0);
  const overchargePercentage = totalFairPrice > 0
    ? Math.round(((totalBilled - totalFairPrice) / totalFairPrice) * 100)
    : 0;

  // Generate summary notes
  const notes = generateSummaryNotes({
    flaggedItems,
    totalBilled,
    totalOvercharge,
    benchmarksFound,
    benchmarksNotFound,
  });

  return {
    flaggedItems,
    totalBilled,
    totalFairPrice,
    totalOvercharge,
    overchargePercentage,
    benchmarksFound,
    benchmarksNotFound,
    notes,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

async function getHospitalPrices(hospitalCcn: string): Promise<Map<string, number>> {
  const prices = await prisma.hospitalPrice.findMany({
    where: { hospital: { ccn: hospitalCcn } },
    select: { cptCode: true, cashPrice: true },
  });

  const priceMap = new Map<string, number>();
  for (const price of prices) {
    if (price.cashPrice) {
      priceMap.set(price.cptCode, Number(price.cashPrice));
    }
  }

  return priceMap;
}

async function getPriceBenchmark(
  cptCode: string,
  state: string,
  hospitalPrices: Map<string, number>
): Promise<PriceBenchmark | null> {
  // 1. Try hospital-specific cash price first (most relevant)
  const hospitalCashPrice = hospitalPrices.get(cptCode);

  // 2. Get national/regional benchmark
  const benchmark = await prisma.procedurePrice.findFirst({
    where: {
      cptCode,
      OR: [
        { state }, // State-specific
        { state: null }, // National fallback
      ],
    },
    orderBy: { state: 'desc' }, // Prefer state-specific
  });

  if (!benchmark && !hospitalCashPrice) {
    return null;
  }

  // Determine fair price (prefer hospital's own cash price, then regional data)
  let fairCashPrice: number;
  let source: string;

  if (hospitalCashPrice) {
    // Use hospital's published cash price
    fairCashPrice = hospitalCashPrice;
    source = 'hospital_transparency';
  } else if (benchmark?.fairCashPriceMedian) {
    fairCashPrice = Number(benchmark.fairCashPriceMedian);
    source = 'regional_median';
  } else if (benchmark?.fairCashPriceLow && benchmark?.fairCashPriceHigh) {
    // Use midpoint of range
    fairCashPrice = (Number(benchmark.fairCashPriceLow) + Number(benchmark.fairCashPriceHigh)) / 2;
    source = 'regional_range';
  } else if (benchmark?.medicareFacilityRate) {
    // Fall back to Medicare rate * 1.5 as fair cash estimate
    fairCashPrice = Number(benchmark.medicareFacilityRate) * 1.5;
    source = 'medicare_derived';
  } else {
    return null;
  }

  return {
    cptCode,
    fairCashPrice,
    medicareRate: benchmark?.medicareFacilityRate ? Number(benchmark.medicareFacilityRate) : null,
    source,
  };
}

function getSeverity(markupPercentage: number): 'low' | 'medium' | 'high' | 'extreme' {
  if (markupPercentage >= MARKUP_THRESHOLDS.extreme) return 'extreme';
  if (markupPercentage >= MARKUP_THRESHOLDS.high) return 'high';
  if (markupPercentage >= MARKUP_THRESHOLDS.medium) return 'medium';
  return 'low';
}

function generateItemNotes(
  item: BillLineItem,
  benchmark: PriceBenchmark,
  markupPercentage: number
): string {
  const lines: string[] = [];

  if (markupPercentage >= MARKUP_THRESHOLDS.extreme) {
    lines.push(`EXTREME MARKUP: This item is priced ${Math.round(markupPercentage)}% above fair market rate.`);
  } else if (markupPercentage >= MARKUP_THRESHOLDS.high) {
    lines.push(`HIGH MARKUP: This item is priced ${Math.round(markupPercentage)}% above fair market rate.`);
  } else {
    lines.push(`This item is priced ${Math.round(markupPercentage)}% above fair market rate.`);
  }

  if (benchmark.medicareRate) {
    const medicareMarkup = ((Number(item.billedAmount) - benchmark.medicareRate) / benchmark.medicareRate) * 100;
    lines.push(`Medicare pays $${benchmark.medicareRate.toFixed(2)} for this service (${Math.round(medicareMarkup)}% markup over Medicare).`);
  }

  lines.push(`Fair cash price: $${benchmark.fairCashPrice.toFixed(2)} (source: ${benchmark.source})`);

  return lines.join(' ');
}

function generateSummaryNotes(params: {
  flaggedItems: PriceFlaggedItem[];
  totalBilled: number;
  totalOvercharge: number;
  benchmarksFound: number;
  benchmarksNotFound: string[];
}): string {
  const { flaggedItems, totalBilled, totalOvercharge, benchmarksFound, benchmarksNotFound } = params;

  const lines: string[] = [];

  if (flaggedItems.length === 0) {
    lines.push('No significant price discrepancies were found in the items we could analyze.');
  } else {
    lines.push(`Found ${flaggedItems.length} item(s) priced significantly above fair market rate.`);
    lines.push(`Total potential overcharge: $${totalOvercharge.toFixed(2)} (${Math.round((totalOvercharge / totalBilled) * 100)}% of bill)`);

    // Highlight extreme cases
    const extremeCases = flaggedItems.filter(f => f.severity === 'extreme');
    if (extremeCases.length > 0) {
      lines.push('');
      lines.push(`⚠️ ${extremeCases.length} item(s) show EXTREME markup (600%+ above fair price):`);
      for (const item of extremeCases.slice(0, 3)) {
        lines.push(`  • ${item.description}: $${item.billedAmount} (fair price: $${item.fairPrice})`);
      }
    }
  }

  if (benchmarksNotFound.length > 0) {
    lines.push('');
    lines.push(`Note: ${benchmarksNotFound.length} item(s) could not be analyzed (no benchmark data available).`);
  }

  lines.push('');
  lines.push(`Analysis coverage: ${benchmarksFound} of ${benchmarksFound + benchmarksNotFound.length} line items with CPT codes.`);

  return lines.join('\n');
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export async function lookupFairPrice(
  cptCode: string,
  state: string = 'TX'
): Promise<{
  fairPrice: number | null;
  medicareRate: number | null;
  priceRange: { low: number; high: number } | null;
  description: string | null;
}> {
  const benchmark = await prisma.procedurePrice.findFirst({
    where: {
      cptCode,
      OR: [
        { state },
        { state: null },
      ],
    },
    orderBy: { state: 'desc' },
  });

  if (!benchmark) {
    return {
      fairPrice: null,
      medicareRate: null,
      priceRange: null,
      description: null,
    };
  }

  return {
    fairPrice: benchmark.fairCashPriceMedian ? Number(benchmark.fairCashPriceMedian) : null,
    medicareRate: benchmark.medicareFacilityRate ? Number(benchmark.medicareFacilityRate) : null,
    priceRange: benchmark.fairCashPriceLow && benchmark.fairCashPriceHigh
      ? {
          low: Number(benchmark.fairCashPriceLow),
          high: Number(benchmark.fairCashPriceHigh),
        }
      : null,
    description: benchmark.description,
  };
}
