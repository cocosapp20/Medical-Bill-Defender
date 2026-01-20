// Medical Bill Defender - Coding Error Detection Filter
// Detects unbundling, duplicate charges, and other coding violations using NCCI edits

// Using prisma stub until database is set up
import { prisma } from '../prisma-stub';
import { BillWithDetails, BillLineItem } from '../types';

// ============================================================================
// TYPES
// ============================================================================

export interface CodingError {
  type: CodingErrorType;
  lineItemId: string;
  relatedLineItemId?: string;
  cptCode: string;
  relatedCptCode?: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  potentialSavings: number;
  recommendation: string;
}

export type CodingErrorType =
  | 'unbundling'
  | 'duplicate'
  | 'upcoding_suspected'
  | 'mutually_exclusive'
  | 'modifier_issue';

interface NcciEdit {
  comprehensiveCode: string;
  componentCode: string;
  modifierIndicator: number;
}

// ============================================================================
// COMMON UNBUNDLING PAIRS
// These are frequently unbundled codes - used when NCCI database isn't available
// ============================================================================

const COMMON_UNBUNDLING_PAIRS: Array<{
  comprehensive: string;
  components: string[];
  description: string;
}> = [
  {
    comprehensive: '74178',
    components: ['74176', '74177'],
    description: 'CT Abdomen/Pelvis with and without contrast should be billed as single code 74178',
  },
  {
    comprehensive: '72197',
    components: ['72195', '72196'],
    description: 'MRI Pelvis with and without contrast should be billed as single code 72197',
  },
  {
    comprehensive: '70553',
    components: ['70551', '70552'],
    description: 'MRI Brain with and without contrast should be billed as single code 70553',
  },
  {
    comprehensive: '73723',
    components: ['73721', '73722'],
    description: 'MRI Lower Extremity Joint with and without contrast should be billed as 73723',
  },
  {
    comprehensive: '73223',
    components: ['73221', '73222'],
    description: 'MRI Upper Extremity Joint with and without contrast should be billed as 73223',
  },
  {
    comprehensive: '71275',
    components: ['71271', '71270'],
    description: 'CT Angiography Chest should not be billed with standard chest CT',
  },
  {
    comprehensive: '93306',
    components: ['93303', '93304', '93321'],
    description: 'Complete echocardiogram includes multiple components',
  },
  {
    comprehensive: '99291',
    components: ['99281', '99282', '99283', '99284', '99285'],
    description: 'Critical care includes ER evaluation - should not bill both',
  },
];

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export async function detectCodingErrors(bill: BillWithDetails): Promise<CodingError[]> {
  const { lineItems } = bill;
  const errors: CodingError[] = [];

  // Extract all CPT codes from the bill
  const cptCodes = lineItems
    .filter(item => item.cptCode)
    .map(item => ({
      id: item.id,
      code: item.cptCode!,
      amount: Number(item.billedAmount),
      description: item.description,
    }));

  if (cptCodes.length === 0) {
    return errors;
  }

  // 1. Check for unbundling violations
  const unbundlingErrors = await checkUnbundling(cptCodes);
  errors.push(...unbundlingErrors);

  // 2. Check for duplicate charges
  const duplicateErrors = checkDuplicates(lineItems);
  errors.push(...duplicateErrors);

  // 3. Check for mutually exclusive codes
  const mutuallyExclusiveErrors = await checkMutuallyExclusive(cptCodes);
  errors.push(...mutuallyExclusiveErrors);

  // 4. Check for common upcoding patterns
  const upcodingErrors = checkUpcodingSuspects(lineItems);
  errors.push(...upcodingErrors);

  return errors;
}

// ============================================================================
// UNBUNDLING DETECTION
// ============================================================================

async function checkUnbundling(
  cptCodes: Array<{ id: string; code: string; amount: number; description: string | null }>
): Promise<CodingError[]> {
  const errors: CodingError[] = [];
  const codesOnBill = new Set(cptCodes.map(c => c.code));

  // Check against known unbundling pairs
  for (const pair of COMMON_UNBUNDLING_PAIRS) {
    const componentsOnBill = pair.components.filter(c => codesOnBill.has(c));

    if (componentsOnBill.length >= 2) {
      // Found unbundling - both component codes billed instead of comprehensive
      const componentItems = cptCodes.filter(c => componentsOnBill.includes(c.code));
      const totalComponentCost = componentItems.reduce((sum, item) => sum + item.amount, 0);

      // Estimate comprehensive code cost (typically less than sum of components)
      const estimatedComprehensiveCost = totalComponentCost * 0.6;
      const potentialSavings = totalComponentCost - estimatedComprehensiveCost;

      errors.push({
        type: 'unbundling',
        lineItemId: componentItems[0].id,
        relatedLineItemId: componentItems[1]?.id,
        cptCode: componentItems[0].code,
        relatedCptCode: componentItems[1]?.code,
        description: `POSSIBLE UNBUNDLING: ${pair.description}. Codes ${componentsOnBill.join(', ')} were billed separately but may need to be billed as ${pair.comprehensive}.`,
        severity: 'high',
        potentialSavings,
        recommendation: `Request that the billing department review whether codes ${componentsOnBill.join(' and ')} should be combined into comprehensive code ${pair.comprehensive}.`,
      });
    }
  }

  // Check against NCCI database if available
  const ncciErrors = await checkNcciUnbundling(cptCodes);
  errors.push(...ncciErrors);

  return errors;
}

async function checkNcciUnbundling(
  cptCodes: Array<{ id: string; code: string; amount: number; description: string | null }>
): Promise<CodingError[]> {
  const errors: CodingError[] = [];
  const codes = cptCodes.map(c => c.code);

  // Query NCCI edits for any pairs of codes on this bill
  const ncciEdits = await prisma.ncciEdit.findMany({
    where: {
      AND: [
        { comprehensiveCode: { in: codes } },
        { componentCode: { in: codes } },
        { modifierIndicator: 0 }, // 0 = never allowed together
        {
          OR: [
            { terminationDate: null },
            { terminationDate: { gte: new Date() } },
          ],
        },
      ],
    },
  });

  for (const edit of ncciEdits) {
    const comprehensiveItem = cptCodes.find(c => c.code === edit.comprehensiveCode);
    const componentItem = cptCodes.find(c => c.code === edit.componentCode);

    if (comprehensiveItem && componentItem) {
      errors.push({
        type: 'unbundling',
        lineItemId: componentItem.id,
        relatedLineItemId: comprehensiveItem.id,
        cptCode: componentItem.code,
        relatedCptCode: comprehensiveItem.code,
        description: `NCCI EDIT VIOLATION: Code ${componentItem.code} should not be billed separately when ${comprehensiveItem.code} is also billed. The comprehensive code already includes this service.`,
        severity: 'high',
        potentialSavings: componentItem.amount,
        recommendation: `Request removal of code ${componentItem.code} as it is included in ${comprehensiveItem.code} per CMS NCCI guidelines.`,
      });
    }
  }

  return errors;
}

// ============================================================================
// DUPLICATE DETECTION
// ============================================================================

function checkDuplicates(lineItems: BillLineItem[]): CodingError[] {
  const errors: CodingError[] = [];

  // Group by CPT code
  const codeGroups = new Map<string, BillLineItem[]>();
  for (const item of lineItems) {
    if (!item.cptCode) continue;

    const existing = codeGroups.get(item.cptCode) || [];
    existing.push(item);
    codeGroups.set(item.cptCode, existing);
  }

  // Check for duplicates
  for (const [cptCode, items] of codeGroups) {
    if (items.length <= 1) continue;

    // Check if quantities are > 1 (legitimate) or if there are duplicate line items
    const singleQuantityItems = items.filter(item => item.quantity === 1);

    if (singleQuantityItems.length > 1) {
      // Potential duplicates - same code billed multiple times with quantity 1
      const totalDuplicateCharges = singleQuantityItems
        .slice(1) // All but the first (legitimate) charge
        .reduce((sum, item) => sum + Number(item.billedAmount), 0);

      errors.push({
        type: 'duplicate',
        lineItemId: singleQuantityItems[1].id,
        relatedLineItemId: singleQuantityItems[0].id,
        cptCode,
        description: `POSSIBLE DUPLICATE: Code ${cptCode} appears ${singleQuantityItems.length} times on the bill with quantity 1. This may be a duplicate charge.`,
        severity: 'medium',
        potentialSavings: totalDuplicateCharges,
        recommendation: `Request clarification on why code ${cptCode} was billed ${singleQuantityItems.length} times. If duplicate, request removal of extra charges.`,
      });
    }
  }

  return errors;
}

// ============================================================================
// MUTUALLY EXCLUSIVE CODE DETECTION
// ============================================================================

async function checkMutuallyExclusive(
  cptCodes: Array<{ id: string; code: string; amount: number; description: string | null }>
): Promise<CodingError[]> {
  const errors: CodingError[] = [];
  const codes = cptCodes.map(c => c.code);

  // Query NCCI edits for mutually exclusive pairs (edit type indicates this)
  const ncciEdits = await prisma.ncciEdit.findMany({
    where: {
      AND: [
        { comprehensiveCode: { in: codes } },
        { componentCode: { in: codes } },
        { editType: 'medically_unlikely' }, // MUE - mutually exclusive
        {
          OR: [
            { terminationDate: null },
            { terminationDate: { gte: new Date() } },
          ],
        },
      ],
    },
  });

  for (const edit of ncciEdits) {
    const item1 = cptCodes.find(c => c.code === edit.comprehensiveCode);
    const item2 = cptCodes.find(c => c.code === edit.componentCode);

    if (item1 && item2) {
      const lowerCostItem = item1.amount < item2.amount ? item1 : item2;

      errors.push({
        type: 'mutually_exclusive',
        lineItemId: item1.id,
        relatedLineItemId: item2.id,
        cptCode: item1.code,
        relatedCptCode: item2.code,
        description: `MUTUALLY EXCLUSIVE CODES: ${item1.code} and ${item2.code} are typically not performed together. One may be billed in error.`,
        severity: 'medium',
        potentialSavings: lowerCostItem.amount,
        recommendation: `Request clarification on why both ${item1.code} and ${item2.code} were performed during the same visit.`,
      });
    }
  }

  return errors;
}

// ============================================================================
// UPCODING DETECTION (Pattern-Based)
// ============================================================================

function checkUpcodingSuspects(lineItems: BillLineItem[]): CodingError[] {
  const errors: CodingError[] = [];

  // Check ER evaluation codes for potential upcoding
  const erCodes = lineItems.filter(item =>
    item.cptCode && ['99281', '99282', '99283', '99284', '99285'].includes(item.cptCode)
  );

  // If highest level ER code (99285) is used, flag for review
  const highestErCode = erCodes.find(item => item.cptCode === '99285');
  if (highestErCode) {
    errors.push({
      type: 'upcoding_suspected',
      lineItemId: highestErCode.id,
      cptCode: highestErCode.cptCode!,
      description: `HIGH-LEVEL ER CODE: Code 99285 represents the highest complexity ER visit. This code is sometimes used when a lower-level code (99283 or 99284) would be appropriate.`,
      severity: 'low',
      potentialSavings: Number(highestErCode.billedAmount) * 0.3, // Estimate 30% if downcoded
      recommendation: `If your ER visit was routine (e.g., minor injury, simple illness), request documentation justifying the 99285 complexity level.`,
    });
  }

  // Check for high-level hospital observation codes
  const observationCodes = lineItems.filter(item =>
    item.cptCode && ['99221', '99222', '99223'].includes(item.cptCode)
  );

  const highestObsCode = observationCodes.find(item => item.cptCode === '99223');
  if (highestObsCode) {
    errors.push({
      type: 'upcoding_suspected',
      lineItemId: highestObsCode.id,
      cptCode: highestObsCode.cptCode!,
      description: `HIGH-LEVEL OBSERVATION CODE: Code 99223 represents high-complexity initial hospital care. Verify this matches the complexity of your condition.`,
      severity: 'low',
      potentialSavings: Number(highestObsCode.billedAmount) * 0.25,
      recommendation: `Request medical records to verify the documented complexity justifies code 99223.`,
    });
  }

  return errors;
}

// ============================================================================
// UTILITY EXPORTS
// ============================================================================

export async function lookupNcciEdit(
  code1: string,
  code2: string
): Promise<NcciEdit | null> {
  const edit = await prisma.ncciEdit.findFirst({
    where: {
      AND: [
        {
          OR: [
            { comprehensiveCode: code1, componentCode: code2 },
            { comprehensiveCode: code2, componentCode: code1 },
          ],
        },
        {
          OR: [
            { terminationDate: null },
            { terminationDate: { gte: new Date() } },
          ],
        },
      ],
    },
  });

  return edit;
}

export function getCommonUnbundlingPairs(): typeof COMMON_UNBUNDLING_PAIRS {
  return COMMON_UNBUNDLING_PAIRS;
}
