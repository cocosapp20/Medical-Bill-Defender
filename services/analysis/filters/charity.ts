// Medical Bill Defender - Charity Care Eligibility Filter
// Checks if user qualifies for hospital financial assistance under IRS 501(r)

// Using prisma stub until database is set up
import { prisma } from '../prisma-stub';
import { BillWithDetails } from '../types';

// ============================================================================
// TYPES
// ============================================================================

export interface CharityResult {
  eligible: boolean;
  fplPercentage: number | null;
  discountPercentage: number | null;
  potentialSavings: number | null;
  hospitalIsNonprofit: boolean;
  hospitalPolicy: HospitalCharityPolicy | null;
  policyUrl: string | null;
  notes: string;
  confirmedIncome: boolean;
}

export interface HospitalCharityPolicy {
  hospitalName: string;
  freeCareLimitFpl: number; // % of FPL for 100% free care
  discountLimitFpl: number; // % of FPL for discounted care
  discountTiers: DiscountTier[];
}

export interface DiscountTier {
  maxFplPercentage: number;
  discountPercentage: number;
}

interface FederalPovertyLevel {
  baseAmount: number;
  perPersonAmount: number;
}

// ============================================================================
// FEDERAL POVERTY LEVEL DATA (2024)
// Updated annually from HHS guidelines
// ============================================================================

const FPL_2024: Record<string, FederalPovertyLevel> = {
  contiguous: {
    baseAmount: 15060,    // 1-person household
    perPersonAmount: 5380, // Each additional person
  },
  alaska: {
    baseAmount: 18810,
    perPersonAmount: 6730,
  },
  hawaii: {
    baseAmount: 17310,
    perPersonAmount: 6190,
  },
};

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export async function checkCharityEligibility(bill: BillWithDetails): Promise<CharityResult> {
  const { user } = bill;

  // 1. Get hospital info
  const hospital = bill.hospitalCcn
    ? await prisma.hospital.findUnique({ where: { ccn: bill.hospitalCcn } })
    : null;

  // 2. Check if hospital is nonprofit (required for 501(r))
  const hospitalIsNonprofit = hospital?.isNonprofit ?? false;

  if (!hospitalIsNonprofit) {
    return {
      eligible: false,
      fplPercentage: null,
      discountPercentage: null,
      potentialSavings: null,
      hospitalIsNonprofit: false,
      hospitalPolicy: null,
      policyUrl: null,
      notes: 'This hospital is not a nonprofit. Charity care under IRS 501(r) does not apply, but you may still be able to negotiate.',
      confirmedIncome: false,
    };
  }

  // 3. Check if we have user income data
  if (!user.annualIncomeRange || !user.householdSize) {
    return {
      eligible: false,
      fplPercentage: null,
      discountPercentage: null,
      potentialSavings: null,
      hospitalIsNonprofit: true,
      hospitalPolicy: null,
      policyUrl: hospital?.charityCareUrl || null,
      notes: 'Please provide your household income and size to check charity care eligibility.',
      confirmedIncome: false,
    };
  }

  // 4. Calculate FPL percentage
  const estimatedIncome = parseIncomeRange(user.annualIncomeRange);
  const fplPercentage = calculateFplPercentage(
    estimatedIncome,
    user.householdSize,
    user.state || 'TX' // Default to contiguous US
  );

  // 5. Get hospital's charity care policy
  const hospitalPolicy = await getHospitalCharityPolicy(hospital);

  // 6. Determine eligibility and discount
  const { eligible, discountPercentage } = determineEligibility(
    fplPercentage,
    hospitalPolicy
  );

  // 7. Calculate potential savings
  const totalBilled = bill.totalBilled ? Number(bill.totalBilled) : 0;
  const potentialSavings = eligible && discountPercentage
    ? totalBilled * (discountPercentage / 100)
    : null;

  // 8. Generate notes
  const notes = generateCharityNotes({
    eligible,
    fplPercentage,
    discountPercentage,
    hospitalName: hospital?.name || bill.hospitalName || 'the hospital',
    hospitalPolicy,
  });

  return {
    eligible,
    fplPercentage,
    discountPercentage,
    potentialSavings,
    hospitalIsNonprofit: true,
    hospitalPolicy,
    policyUrl: hospital?.charityCareUrl || null,
    notes,
    confirmedIncome: true,
  };
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function parseIncomeRange(incomeRange: string): number {
  // Format: "40000-60000" or "40000" or "<30000" or ">100000"
  if (incomeRange.startsWith('<')) {
    return parseInt(incomeRange.slice(1)) * 0.75; // Assume 75% of max
  }
  if (incomeRange.startsWith('>')) {
    return parseInt(incomeRange.slice(1)) * 1.25; // Assume 125% of min
  }
  if (incomeRange.includes('-')) {
    const [min, max] = incomeRange.split('-').map(Number);
    return (min + max) / 2; // Use midpoint
  }
  return parseInt(incomeRange);
}

function calculateFplPercentage(
  income: number,
  householdSize: number,
  state: string
): number {
  // Determine which FPL table to use
  let fplData: FederalPovertyLevel;
  if (state === 'AK') {
    fplData = FPL_2024.alaska;
  } else if (state === 'HI') {
    fplData = FPL_2024.hawaii;
  } else {
    fplData = FPL_2024.contiguous;
  }

  // Calculate FPL for household size
  // FPL = base + (perPerson * (householdSize - 1))
  const fplAmount = fplData.baseAmount + (fplData.perPersonAmount * (householdSize - 1));

  // Calculate percentage
  const percentage = (income / fplAmount) * 100;

  return Math.round(percentage);
}

async function getHospitalCharityPolicy(
  hospital: any | null
): Promise<HospitalCharityPolicy | null> {
  if (!hospital) return getDefaultCharityPolicy();

  // If we have hospital-specific data
  if (hospital.charityCareIncomeLimitFree || hospital.charityCareIncomeLimitDiscount) {
    return {
      hospitalName: hospital.name,
      freeCareLimitFpl: hospital.charityCareIncomeLimitFree || 200,
      discountLimitFpl: hospital.charityCareIncomeLimitDiscount || 400,
      discountTiers: buildDiscountTiers(
        hospital.charityCareIncomeLimitFree || 200,
        hospital.charityCareIncomeLimitDiscount || 400
      ),
    };
  }

  // Return default policy based on typical nonprofit hospital policies
  return getDefaultCharityPolicy();
}

function getDefaultCharityPolicy(): HospitalCharityPolicy {
  // Based on analysis of major hospital system policies
  // Most nonprofit hospitals offer similar tiers
  return {
    hospitalName: 'Default Policy',
    freeCareLimitFpl: 200,  // 100% free under 200% FPL
    discountLimitFpl: 400,  // Some discount up to 400% FPL
    discountTiers: [
      { maxFplPercentage: 200, discountPercentage: 100 },
      { maxFplPercentage: 250, discountPercentage: 75 },
      { maxFplPercentage: 300, discountPercentage: 50 },
      { maxFplPercentage: 400, discountPercentage: 25 },
    ],
  };
}

function buildDiscountTiers(freeLimit: number, discountLimit: number): DiscountTier[] {
  const tiers: DiscountTier[] = [
    { maxFplPercentage: freeLimit, discountPercentage: 100 },
  ];

  // Add intermediate tiers
  const range = discountLimit - freeLimit;
  if (range > 0) {
    const steps = Math.min(3, Math.floor(range / 50));
    const stepSize = range / (steps + 1);

    for (let i = 1; i <= steps; i++) {
      const fpl = freeLimit + (stepSize * i);
      const discount = 100 - (i * (75 / (steps + 1)));
      tiers.push({
        maxFplPercentage: Math.round(fpl),
        discountPercentage: Math.round(discount),
      });
    }
  }

  tiers.push({ maxFplPercentage: discountLimit, discountPercentage: 25 });

  return tiers;
}

function determineEligibility(
  fplPercentage: number,
  policy: HospitalCharityPolicy | null
): { eligible: boolean; discountPercentage: number | null } {
  if (!policy) {
    // No policy found, use conservative estimate
    if (fplPercentage <= 200) {
      return { eligible: true, discountPercentage: 100 };
    }
    if (fplPercentage <= 400) {
      return { eligible: true, discountPercentage: 50 };
    }
    return { eligible: false, discountPercentage: null };
  }

  // Check against policy tiers
  for (const tier of policy.discountTiers.sort((a, b) => a.maxFplPercentage - b.maxFplPercentage)) {
    if (fplPercentage <= tier.maxFplPercentage) {
      return {
        eligible: true,
        discountPercentage: tier.discountPercentage,
      };
    }
  }

  return { eligible: false, discountPercentage: null };
}

function generateCharityNotes(params: {
  eligible: boolean;
  fplPercentage: number;
  discountPercentage: number | null;
  hospitalName: string;
  hospitalPolicy: HospitalCharityPolicy | null;
}): string {
  const { eligible, fplPercentage, discountPercentage, hospitalName, hospitalPolicy } = params;

  const lines: string[] = [];

  lines.push(`Your household income is approximately ${fplPercentage}% of the Federal Poverty Level.`);

  if (eligible && discountPercentage) {
    if (discountPercentage === 100) {
      lines.push(`Based on ${hospitalName}'s Financial Assistance Policy, you likely qualify for 100% FREE CARE.`);
      lines.push('Under IRS Section 501(r), nonprofit hospitals are required to offer financial assistance to eligible patients.');
    } else {
      lines.push(`Based on ${hospitalName}'s Financial Assistance Policy, you likely qualify for a ${discountPercentage}% discount.`);
    }

    lines.push('');
    lines.push('RECOMMENDED ACTION:');
    lines.push('1. Request a Financial Assistance Application from the hospital');
    lines.push('2. Provide proof of income (pay stubs, tax return, or signed statement)');
    lines.push('3. Submit the application — they must respond within a reasonable time');

    if (hospitalPolicy) {
      lines.push('');
      lines.push('POLICY DETAILS:');
      lines.push(`• Free care: Income up to ${hospitalPolicy.freeCareLimitFpl}% FPL`);
      lines.push(`• Discounted care: Income up to ${hospitalPolicy.discountLimitFpl}% FPL`);
    }
  } else {
    lines.push(`At ${fplPercentage}% of FPL, you may not automatically qualify for charity care.`);
    lines.push('However, many hospitals offer hardship exceptions or payment plans.');
    lines.push('It is still worth applying — especially if you have high medical expenses relative to income.');
  }

  return lines.join('\n');
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export function getFplAmount(householdSize: number, state: string = 'TX'): number {
  let fplData: FederalPovertyLevel;
  if (state === 'AK') {
    fplData = FPL_2024.alaska;
  } else if (state === 'HI') {
    fplData = FPL_2024.hawaii;
  } else {
    fplData = FPL_2024.contiguous;
  }

  return fplData.baseAmount + (fplData.perPersonAmount * (householdSize - 1));
}

export function getFplPercentage(income: number, householdSize: number, state: string = 'TX'): number {
  const fplAmount = getFplAmount(householdSize, state);
  return Math.round((income / fplAmount) * 100);
}
