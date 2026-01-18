// API Response Types

export interface PricingInfo {
  cash_price: number | null;
  cash_price_range: { min: number; max: number } | null;
  negotiated_rate: number | null;
  negotiated_rate_available: boolean;
  billing_class: string | null;
  includes_professional_fee: boolean;
}

export interface RateRatioInfo {
  ratio: number | null;
  premium_percent: number | null;
  baseline_type: string | null;
  baseline_value: number | null;
  interpretation: string;
}

export interface ConfidenceInfo {
  tier: 'high' | 'medium' | 'low';
  score: number;
  last_updated: string | null;
  warnings: string[];
}

export interface RiskScoreInfo {
  score: number;
  tier: 'low' | 'medium' | 'high';
  tier_label: string;
  top_drivers: string[];
}

export interface SearchResult {
  hospital_id: string;
  hospital_name: string;
  system_name: string | null;
  distance_miles: number;
  address: string;
  latitude: number | null;
  longitude: number | null;
  pricing: PricingInfo;
  rate_ratio: RateRatioInfo;
  confidence: ConfidenceInfo;
  risk_score: RiskScoreInfo;
}

export interface QueryInfo {
  procedure_interpreted: string;
  procedure_codes: string[];
  payer_matched: string | null;
  location: {
    zip: string;
    city: string;
    state: string;
  };
  radius_miles: number;
}

export interface BaselineInfo {
  procedure: string;
  regional_median: number | null;
  sample_size: number;
}

export interface SearchMeta {
  total_results: number;
  returned: number;
  baseline_info: BaselineInfo | null;
}

export interface SearchResponse {
  query: QueryInfo;
  results: SearchResult[];
  meta: SearchMeta;
}

export interface ProcedureSuggestion {
  display: string;
  description: string | null;
  procedure_family_id: string | null;
  procedure_code: string | null;
  code_type: string | null;
  primary_codes: string[];
  match_type: string;
}

export interface ProcedureSuggestResponse {
  suggestions: ProcedureSuggestion[];
}

export interface HospitalSuggestion {
  id: string;
  name: string;
  location: string;
  score: number;
}

export interface HospitalSearchResult {
  hospital_id: string;
  name: string;
  system_name: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  match_score: number;
  match_type: string;
}

export interface HospitalSearchResponse {
  query: string;
  results: HospitalSearchResult[];
  total_count: number;
}

export interface ProcedureFamily {
  id: string;
  name: string;
  description: string | null;
  body_system: string;
  primary_code: string | null;
}

export interface ProcedureCategory {
  body_system: string;
  display_name: string;
  procedures: ProcedureFamily[];
}

export interface AllProceduresResponse {
  categories: ProcedureCategory[];
  total_count: number;
}

// Hospital Detail Types
export interface HospitalLocation {
  address: string;
  city: string;
  state: string;
  zip_code: string;
  latitude: number | null;
  longitude: number | null;
  is_primary: boolean;
}

export interface HospitalBasicInfo {
  id: string;
  name: string;
  system_name: string | null;
  facility_type: string | null;
  website: string | null;
  locations: HospitalLocation[];
}

export interface DataQualityInfo {
  confidence_tier: string;
  confidence_score: number;
  last_updated: string | null;
  mrf_source: string | null;
  total_procedures: number;
  total_payers: number;
  completeness: {
    has_cash_prices: boolean;
    has_negotiated_rates: boolean;
    payer_coverage_percent: number;
  };
}

export interface RiskDriver {
  label: string;
  description: string;
  explanation: string | null;
}

export interface RiskAssessment {
  score: number;
  tier: string;
  tier_label: string;
  drivers: RiskDriver[];
  questions_to_ask: string[];
  disclaimer: string;
}

export interface PayerRate {
  payer: string;
  plan: string | null;
  rate: number;
  rate_type: string;
  effective_date: string | null;
}

export interface CashPrices {
  gross_charge: number | null;
  discounted_cash: number | null;
  minimum: number | null;
  maximum: number | null;
}

export interface ProcedureInfo {
  code: string;
  code_type: string;
  description: string;
  family: string | null;
}

export interface RateRatioDetail {
  ratio: number | null;
  premium_percent: number | null;
  baseline_type: string | null;
  baseline_value: number | null;
  confidence: string;
}

export interface ProcedurePricing {
  procedure: ProcedureInfo;
  cash_prices: CashPrices;
  negotiated_rates: PayerRate[];
  rate_ratio: RateRatioDetail;
  risk_assessment: RiskAssessment;
}

export interface HospitalDetail {
  hospital: HospitalBasicInfo;
  data_quality: DataQualityInfo;
  procedure_pricing: ProcedurePricing | null;
  available_payers: { id: string; name: string; procedure_count: number }[];
}

// Auth Types
export interface User {
  id: string;
  email: string;
  name: string;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface AuthResponse {
  user: User;
  token: Token;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
}

// Bill Upload Types
export interface UploadedBill {
  id: string;
  filename: string;
  file_type: string;
  upload_status: 'pending' | 'processing' | 'completed' | 'failed';
  ocr_status: 'pending' | 'processing' | 'completed' | 'failed';
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  provider_name: string | null;
  service_date: string | null;
  total_billed: number | null;
  patient_responsibility: number | null;
  created_at: string;
}

export interface ExtractedCharge {
  id: string;
  line_number: number;
  description: string;
  procedure_code: string | null;
  code_type: string | null;
  quantity: number;
  unit_price: number | null;
  total_price: number | null;
  is_flagged: boolean;
  flag_reason: string | null;
  flag_severity: 'info' | 'warning' | 'critical' | null;
  potential_savings: number | null;
  market_cash_median: number | null;
  price_percentile: number | null;
}

export interface BillAnalysis {
  id: string;
  total_charges: number;
  total_line_items: number;
  flagged_line_items: number;
  total_flagged_amount: number;
  potential_savings_low: number | null;
  potential_savings_high: number | null;
  overall_risk_score: number;
  risk_tier: 'low' | 'medium' | 'high';
  findings: BillFinding[];
  recommendations: string[];
}

export interface BillFinding {
  type: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  description: string;
  affected_charges: string[];
  potential_savings: number | null;
}

// Bill info from API (nested structure)
export interface BillInfo {
  id: string;
  filename: string;
  file_type: string;
  upload_status: 'pending' | 'processing' | 'completed' | 'failed';
  ocr_status: 'pending' | 'processing' | 'completed' | 'failed';
  analysis_status: 'pending' | 'processing' | 'completed' | 'failed';
  provider_name: string | null;
  provider_address?: string | null;
  service_date: string | null;
  statement_date?: string | null;
  account_number?: string | null;
  total_billed: number | null;
  insurance_paid?: number | null;
  patient_responsibility: number | null;
  created_at: string;
}

// API response structure for getBillDetail
export interface BillDetailResponse {
  bill: BillInfo;
  charges: ExtractedCharge[];
  analysis: BillAnalysis | null;
  case_activation?: CaseActivation | null;
}

// Flat structure used by components (combines bill info with analysis)
export interface BillDetail extends BillInfo {
  charges: ExtractedCharge[];
  analysis: BillAnalysis | null;
  case_activation?: CaseActivation | null;
}

// Payment Types
export interface PaymentMethod {
  id: string;
  card_last_four: string | null;
  card_brand: string | null;
  card_exp_month: number | null;
  card_exp_year: number | null;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

export interface PaymentTransaction {
  id: string;
  transaction_type: string;
  amount: number;
  currency: string;
  description: string | null;
  status: string;
  failure_reason: string | null;
  is_affirm_payment: boolean;
  created_at: string;
}

export interface CaseActivation {
  id: string;
  bill_id: string;
  status: 'active' | 'won' | 'lost' | 'cancelled';
  deposit_amount: number;
  deposit_status: string;
  authorized_fee_percent: number;
  max_fee_amount: number;
  activated_at: string;
  resolved_at: string | null;
  original_bill_amount: number | null;
  final_bill_amount: number | null;
  savings_amount: number | null;
  success_fee_amount: number | null;
  success_fee_status: string | null;
  used_affirm: boolean;
}
