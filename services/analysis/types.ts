// Medical Bill Defender - Analysis Engine Types
// Standalone types that mirror Prisma schema for type safety when Prisma client isn't available

// Note: Using number | string instead of Decimal for simplicity
type DecimalLike = number | string | { toString(): string };

// ============================================================================
// LETTER TYPE ENUM
// ============================================================================

export type LetterType =
  | 'charity_request'
  | 'price_dispute'
  | 'coding_dispute'
  | 'balance_billing'
  | 'follow_up'
  | 'comprehensive';

// ============================================================================
// BILL STATUS ENUM
// ============================================================================

export type BillStatus =
  | 'uploaded'
  | 'ocr_processing'
  | 'ocr_complete'
  | 'user_review'
  | 'analyzing'
  | 'analysis_complete'
  | 'letter_generated'
  | 'disputed'
  | 'resolved'
  | 'closed';

// ============================================================================
// USER TYPE
// ============================================================================

export interface User {
  id: string;
  email: string;
  name?: string | null;
  emailVerified?: Date | null;
  image?: string | null;

  // Financial info (for charity care assessment)
  householdSize?: number | null;
  annualIncome?: number | null;
  annualIncomeRange?: string | null; // Format: "40000-60000" or "<30000" or ">100000"
  incomeVerified?: boolean | null;

  // Location (for state-specific laws)
  state?: string | null;
  zipCode?: string | null;

  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// BILL TYPE
// ============================================================================

export interface Bill {
  id: string;
  userId: string;

  // Bill info
  hospitalName?: string | null;
  hospitalCcn?: string | null;
  dateOfService?: Date | null;
  totalBilled?: DecimalLike | null;
  accountNumber?: string | null;

  // Patient info on bill
  patientName?: string | null;

  // User-provided context
  hasInsurance?: boolean | null;
  insuranceCovered?: boolean | null;
  isEmergency?: boolean | null;
  userNotes?: string | null;

  // Status
  status: BillStatus;

  // Files
  originalFileKey?: string | null;
  originalFileType?: string | null;
  originalFileName?: string | null;
  fileSizeBytes?: number | null;

  // OCR results
  ocrCompletedAt?: Date | null;
  ocrConfidence?: DecimalLike | null;
  extractedText?: string | null;
  ocrJobId?: string | null;

  userConfirmedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// BILL LINE ITEM TYPE
// ============================================================================

export interface BillLineItem {
  id: string;
  billId: string;

  // Item details
  lineNumber?: number | null;
  description: string | null; // Required field, but can be null
  cptCode?: string | null;
  revenueCode?: string | null;
  quantity: number;
  unitPrice?: DecimalLike | null;
  billedAmount: DecimalLike;

  serviceDate?: Date | null;

  // Analysis results
  fairPrice?: DecimalLike | null;
  medicareRate?: DecimalLike | null;
  markupPercentage?: DecimalLike | null;

  // Flags
  flagOverpriced: boolean;
  flagCodingError: boolean;
  flagDuplicate: boolean;
  flagUnbundled: boolean;
  flagNotReceived: boolean;

  analysisNotes?: string | null;
  userNotes?: string | null;
  ocrConfidence?: DecimalLike | null;

  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// ANALYSIS TYPE
// ============================================================================

export interface Analysis {
  id: string;
  billId: string;

  // Summary
  potentialSavingsLow?: number | null;
  potentialSavingsHigh?: number | null;
  issuesFound?: number | null;

  // Charity
  charityEligible?: boolean | null;
  charityFplPercentage?: number | null;
  charityDiscountPercentage?: number | null;
  charityPotentialSavings?: number | null;
  charityNotes?: string | null;
  charityPolicyUrl?: string | null;

  // Pricing
  priceIssuesFound?: number | null;
  priceTotalOvercharge?: number | null;
  priceNotes?: string | null;

  // Coding
  codingErrorsFound?: number | null;
  codingErrorTypes?: string | null;
  codingNotes?: string | null;

  // Balance Billing
  balanceBillingViolation?: boolean | null;
  balanceBillingAmount?: number | null;
  balanceBillingNotes?: string | null;

  // Settlement
  recommendedOffer?: number | null;
  settlementStrategy?: string | null;
  settlementNotes?: string | null;

  // Meta
  processingTimeMs?: number | null;
  completedAt?: Date | null;

  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// BILL WITH DETAILS (FOR ANALYSIS)
// ============================================================================

export interface BillWithDetails extends Bill {
  lineItems: BillLineItem[];
  user: User;
}
