// Medical Bill Defender - Dispute Letter Generator
// Generates customized dispute letters based on analysis findings

// Using prisma stub until database is set up
import { prisma } from './prisma-stub';
import { LetterType } from './types';
import { AnalysisResult } from './index';

// ============================================================================
// TYPES
// ============================================================================

export interface LetterGenerationInput {
  billId: string;
  analysisId: string;
  letterType: LetterType;
  userInfo: {
    firstName: string;
    lastName: string;
    address?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    email: string;
    phone?: string;
  };
  billInfo: {
    accountNumber?: string;
    dateOfService?: Date;
    totalBilled: number;
    hospitalName: string;
  };
  analysisResults: AnalysisResult;
}

export interface GeneratedLetter {
  subject: string;
  content: string;
  recipientInfo: {
    name: string;
    email?: string;
    address?: string;
    phone?: string;
    fax?: string;
  };
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================

export async function generateDisputeLetter(
  input: LetterGenerationInput
): Promise<GeneratedLetter> {
  const { letterType, userInfo, billInfo, analysisResults } = input;

  // Get hospital contact info
  const hospital = await prisma.hospital.findFirst({
    where: { name: { contains: billInfo.hospitalName } },
  });

  const recipientInfo = {
    name: `${billInfo.hospitalName} - Patient Financial Services`,
    email: hospital?.billingEmail || undefined,
    address: hospital?.billingAddress || undefined,
    phone: hospital?.billingPhone || undefined,
    fax: hospital?.billingFax || undefined,
  };

  // Generate letter based on type
  let content: string;
  let subject: string;

  switch (letterType) {
    case 'charity_request':
      ({ content, subject } = generateCharityLetter(input));
      break;
    case 'price_dispute':
      ({ content, subject } = generatePriceDisputeLetter(input));
      break;
    case 'coding_dispute':
      ({ content, subject } = generateCodingDisputeLetter(input));
      break;
    case 'balance_billing':
      ({ content, subject } = generateBalanceBillingLetter(input));
      break;
    case 'follow_up':
      ({ content, subject } = generateFollowUpLetter(input));
      break;
    case 'comprehensive':
    default:
      ({ content, subject } = generateComprehensiveLetter(input));
  }

  return {
    subject,
    content,
    recipientInfo,
  };
}

// ============================================================================
// LETTER TEMPLATES
// ============================================================================

function generateComprehensiveLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo, analysisResults } = input;
  const { charityEligibility, priceComparison, codingErrors, balanceBilling } = analysisResults;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const sections: string[] = [];

  // Header
  sections.push(`${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}
${userInfo.phone || ''}

${billInfo.hospitalName}
Patient Financial Services
[Hospital Address]

Re: Formal Dispute and Financial Assistance Request
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Amount Billed: $${billInfo.totalBilled.toLocaleString()}
    Patient: ${userInfo.firstName} ${userInfo.lastName}

Dear Patient Financial Services:`);

  // Opening
  sections.push(`
I am writing to formally dispute the above-referenced balance and request a comprehensive review of my account. After careful analysis of my itemized bill, I have identified several issues that require your attention.`);

  // Charity Care Section (if eligible)
  if (charityEligibility.eligible) {
    sections.push(`
FINANCIAL ASSISTANCE REQUEST
─────────────────────────────────────────────────────────────────────

Based on my household income and family size, I believe I qualify for financial assistance under your hospital's Financial Assistance Policy (FAP), as required by IRS Section 501(r) for nonprofit hospitals.

My household information:
• Household Size: [Your Household Size]
• Annual Household Income: [Your Income Range]
• Estimated Federal Poverty Level: ${charityEligibility.fplPercentage}%

According to publicly available information about your FAP, patients at my income level may qualify for ${charityEligibility.discountPercentage}% assistance.

I am formally requesting:
1. A copy of your Financial Assistance Policy and application
2. Review of my account under your FAP guidelines
3. Information about any documentation required to process my application

I understand that under IRS regulations, you are required to make reasonable efforts to determine FAP eligibility before pursuing extraordinary collection actions.`);
  }

  // Price Dispute Section (if overcharges found)
  if (priceComparison.flaggedItems.length > 0) {
    const topOvercharges = priceComparison.flaggedItems.slice(0, 5);

    sections.push(`
PRICING CONCERNS
─────────────────────────────────────────────────────────────────────

I have compared the charges on my bill to fair market rates and Medicare reimbursement rates. Several items appear to be priced significantly above these benchmarks:

${topOvercharges.map(item => `• ${item.description} (CPT ${item.cptCode})
  Billed: $${item.billedAmount.toLocaleString()}
  Fair Market Price: $${item.fairPrice.toLocaleString()}
  ${item.medicareRate ? `Medicare Rate: $${item.medicareRate.toLocaleString()}` : ''}
  Markup: ${item.markupPercentage}% above fair market`).join('\n\n')}

Total potential overcharge: $${priceComparison.totalOvercharge.toLocaleString()}

I am requesting:
1. Itemized justification for these charges
2. Adjustment to reflect fair market pricing
3. Your published cash/self-pay rates for these services`);
  }

  // Coding Errors Section (if found)
  if (codingErrors.length > 0) {
    sections.push(`
BILLING CODING CONCERNS
─────────────────────────────────────────────────────────────────────

My review has identified potential coding issues that may require correction:

${codingErrors.slice(0, 3).map(error => `• ${error.type.toUpperCase()}: ${error.description}
  CPT Code: ${error.cptCode}${error.relatedCptCode ? ` / ${error.relatedCptCode}` : ''}
  Recommendation: ${error.recommendation}`).join('\n\n')}

I am requesting:
1. Review by your coding department
2. Correction of any billing errors identified
3. Adjusted statement reflecting accurate charges`);
  }

  // Balance Billing Section (if violation)
  if (balanceBilling.violation) {
    sections.push(`
NO SURPRISES ACT DISPUTE
─────────────────────────────────────────────────────────────────────

I believe this bill may violate the No Surprises Act (Public Law 116-260), effective January 1, 2022.

${balanceBilling.notes}

Under federal law, I should only be responsible for my in-network cost-sharing amount. I am requesting:
1. Immediate review under No Surprises Act provisions
2. Adjustment to reflect only my in-network cost-sharing
3. Corrected statement within 30 days

If this dispute is not resolved satisfactorily, I will file a complaint with the Centers for Medicare & Medicaid Services (CMS) and my state insurance commissioner.`);
  }

  // Closing
  sections.push(`
REQUEST FOR RESPONSE
─────────────────────────────────────────────────────────────────────

I am requesting a written response within 30 days addressing each of the concerns raised in this letter. Please include:

1. Confirmation of receipt of this dispute
2. Your determination on my Financial Assistance eligibility (if applicable)
3. Itemized explanation or adjustment for pricing concerns
4. Results of any coding review
5. Your position on any balance billing issues raised

During the pendency of this dispute, I request that you:
• Not report this account to credit bureaus
• Not refer this account to collections
• Not pursue any extraordinary collection actions

I am committed to resolving this matter fairly and promptly. I am prepared to pay any amount determined to be legitimately owed after this review is complete.

Please direct all correspondence regarding this matter to the address and email listed above.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}
Date: ${date}

Enclosures:
• Copy of itemized bill
• [Income documentation, if applying for financial assistance]
• [Insurance Explanation of Benefits, if applicable]`);

  // Legal footer
  sections.push(`
─────────────────────────────────────────────────────────────────────
This letter is sent pursuant to my rights under the Fair Debt Collection Practices Act (15 U.S.C. § 1692g) and applicable state consumer protection laws. I reserve all rights.
─────────────────────────────────────────────────────────────────────`);

  const subject = `Formal Dispute - Account ${billInfo.accountNumber || '[Number]'} - ${userInfo.lastName}`;

  return {
    subject,
    content: sections.join('\n'),
  };
}

function generateCharityLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo, analysisResults } = input;
  const { charityEligibility } = analysisResults;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}

${billInfo.hospitalName}
Patient Financial Services

Re: Financial Assistance Application Request
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Amount Billed: $${billInfo.totalBilled.toLocaleString()}

Dear Patient Financial Services,

I am writing to request consideration under your hospital's Financial Assistance Policy (FAP) for the above-referenced account.

FINANCIAL HARDSHIP

My household is experiencing financial hardship that makes it difficult to pay this medical bill in full. My current financial situation is as follows:

• Household Size: [Number of people in household]
• Annual Household Income: $[Amount] (approximately ${charityEligibility.fplPercentage}% of Federal Poverty Level)
• Employment Status: [Employed/Unemployed/Self-employed]

ELIGIBILITY UNDER YOUR FAP

Based on your hospital's published Financial Assistance Policy, I believe I may qualify for:
${charityEligibility.discountPercentage === 100
  ? '• 100% charity care / full forgiveness of this debt'
  : `• ${charityEligibility.discountPercentage}% discount on my balance`}

REQUEST

I am formally requesting:

1. A copy of your Financial Assistance Policy
2. The Financial Assistance application form
3. A list of required documentation
4. Review of my account under your FAP guidelines
5. Suspension of collection activity while my application is reviewed

I understand that as a 501(c)(3) nonprofit hospital, you are required under IRS Section 501(r) to:
• Have a written Financial Assistance Policy
• Make reasonable efforts to determine eligibility before collection actions
• Provide financial assistance to eligible patients

I am committed to providing any documentation necessary to process my application promptly.

Please contact me at ${userInfo.email}${userInfo.phone ? ` or ${userInfo.phone}` : ''} if you need any additional information.

Thank you for your consideration.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}`;

  const subject = `Financial Assistance Request - Account ${billInfo.accountNumber || '[Number]'}`;

  return { content, subject };
}

function generatePriceDisputeLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo, analysisResults } = input;
  const { priceComparison } = analysisResults;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const topOvercharges = priceComparison.flaggedItems.slice(0, 5);

  const content = `${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}

${billInfo.hospitalName}
Patient Financial Services

Re: Price Dispute
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Amount Billed: $${billInfo.totalBilled.toLocaleString()}

Dear Patient Financial Services,

I am writing to dispute the pricing on my medical bill. After reviewing my itemized statement and comparing charges to fair market rates, I have identified significant discrepancies that I believe warrant review and adjustment.

PRICING CONCERNS

The following items appear to be priced well above fair market rates and Medicare reimbursement benchmarks:

${topOvercharges.map(item => `${item.description} (CPT ${item.cptCode})
• Amount Billed: $${item.billedAmount.toLocaleString()}
• Fair Market Rate: $${item.fairPrice.toLocaleString()}
• Markup: ${item.markupPercentage}% above fair market
`).join('\n')}

Total Disputed Amount: $${priceComparison.totalOvercharge.toLocaleString()}

REQUEST

I am requesting:

1. Written justification for charges exceeding fair market rates
2. Adjustment to reflect reasonable pricing
3. Your published cash-pay/self-pay rates for these services
4. Comparison to what you accept from Medicare/Medicaid for these services

SETTLEMENT OFFER

I am prepared to pay $${priceComparison.totalFairPrice.toLocaleString()} to settle this account, which represents fair market pricing for the services I received.

Please respond within 30 days with your determination. During this dispute period, I request that collection activity be suspended.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}`;

  const subject = `Price Dispute - Account ${billInfo.accountNumber || '[Number]'}`;

  return { content, subject };
}

function generateCodingDisputeLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo, analysisResults } = input;
  const { codingErrors } = analysisResults;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}

${billInfo.hospitalName}
Patient Financial Services

Re: Billing Coding Dispute
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Amount Billed: $${billInfo.totalBilled.toLocaleString()}

Dear Patient Financial Services,

I am writing to dispute potential coding errors on my medical bill. Upon review of my itemized statement, I have identified the following concerns:

CODING ISSUES IDENTIFIED

${codingErrors.map((error, i) => `${i + 1}. ${error.type.toUpperCase()}
   CPT Code(s): ${error.cptCode}${error.relatedCptCode ? ` and ${error.relatedCptCode}` : ''}
   Issue: ${error.description}
   Estimated Overcharge: $${error.potentialSavings.toLocaleString()}
`).join('\n')}

REQUEST FOR REVIEW

I am requesting:

1. Review of these charges by your coding/compliance department
2. Comparison against CMS National Correct Coding Initiative (NCCI) guidelines
3. Correction of any errors identified
4. Adjusted statement reflecting accurate billing

Please respond within 30 days with the results of your review. I am prepared to pay any charges that are verified as correct.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}`;

  const subject = `Coding Dispute - Account ${billInfo.accountNumber || '[Number]'}`;

  return { content, subject };
}

function generateBalanceBillingLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo, analysisResults } = input;
  const { balanceBilling } = analysisResults;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}

${billInfo.hospitalName}
Patient Financial Services

Re: No Surprises Act Dispute - Balance Billing Violation
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Amount Billed: $${billInfo.totalBilled.toLocaleString()}

Dear Patient Financial Services,

I am writing to dispute this bill under the No Surprises Act (Public Law 116-260, Division BB, Title I), which became effective January 1, 2022.

VIOLATION CLAIMED

${balanceBilling.notes}

LEGAL BASIS

Under the No Surprises Act (codified at 42 U.S.C. § 300gg-111), I am protected from balance billing when:
• I receive emergency services
• I receive non-emergency services at an in-network facility from out-of-network providers
• I did not provide prior written consent to waive these protections

The law states that I am only responsible for my in-network cost-sharing amount (deductible, copayment, or coinsurance). The provider must seek payment from my insurance company through the federal Independent Dispute Resolution (IDR) process.

DEMAND

I demand that you:

1. Immediately cease billing me for amounts beyond my in-network cost-sharing
2. Recalculate my bill to reflect only in-network cost-sharing amounts
3. Refund any payments I have made beyond my in-network cost-sharing
4. Provide a corrected statement within 30 days

NOTICE OF INTENT

If this matter is not resolved within 30 calendar days, I will:
• File a complaint with the Centers for Medicare & Medicaid Services (CMS) at cms.gov/nosurprises
• File a complaint with my state insurance commissioner
• File a complaint with the Consumer Financial Protection Bureau
• Consider all legal remedies available to me

I expect your written response within 30 days.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}

cc: [Your Insurance Company]
    State Insurance Commissioner

SENT VIA CERTIFIED MAIL, RETURN RECEIPT REQUESTED`;

  const subject = `URGENT: No Surprises Act Dispute - Account ${billInfo.accountNumber || '[Number]'}`;

  return { content, subject };
}

function generateFollowUpLetter(input: LetterGenerationInput): { content: string; subject: string } {
  const { userInfo, billInfo } = input;

  const date = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const content = `${date}

${userInfo.firstName} ${userInfo.lastName}
${userInfo.address || '[Your Address]'}
${userInfo.city || '[City]'}, ${userInfo.state || '[State]'} ${userInfo.zipCode || '[ZIP]'}
${userInfo.email}

${billInfo.hospitalName}
Patient Financial Services

Re: SECOND REQUEST - Response Required
    Account Number: ${billInfo.accountNumber || '[Account Number]'}
    Date of Service: ${billInfo.dateOfService?.toLocaleDateString() || '[Date of Service]'}
    Original Dispute Date: [Date of First Letter]

Dear Patient Financial Services,

This letter serves as a follow-up to my dispute letter dated [Original Date], regarding the above-referenced account. As of this writing, I have not received a response.

PREVIOUS DISPUTE

On [Original Date], I submitted a formal dispute regarding this account, raising concerns about [brief summary of issues]. A copy of my original dispute letter is attached.

REQUEST FOR IMMEDIATE RESPONSE

I am requesting:

1. Written acknowledgment of my dispute within 10 business days
2. Substantive response to the issues raised within 30 days of this letter
3. Confirmation that collection activity remains suspended during this dispute

NOTICE

Please be advised that:

• Under the Fair Debt Collection Practices Act, you must cease collection activity on disputed debts until verification is provided
• Failure to respond may be considered evidence of agreement with my dispute
• I am documenting all communications for potential regulatory complaints or legal action

I remain willing to resolve this matter amicably. Please contact me at your earliest convenience.

Sincerely,


_______________________________
${userInfo.firstName} ${userInfo.lastName}

Enclosure: Copy of original dispute letter dated [Date]

SENT VIA CERTIFIED MAIL, RETURN RECEIPT REQUESTED`;

  const subject = `SECOND REQUEST: Response Required - Account ${billInfo.accountNumber || '[Number]'}`;

  return { content, subject };
}

// ============================================================================
// EXPORTS
// ============================================================================

export { generateAnalysisReport } from './report-generator';
