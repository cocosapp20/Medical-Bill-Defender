import type {
  SearchResponse,
  ProcedureSuggestResponse,
  HospitalDetail,
  HospitalSuggestion,
  HospitalSearchResponse,
  AllProceduresResponse,
  AuthResponse,
  LoginCredentials,
  RegisterData,
  User,
  UploadedBill,
  BillDetailResponse,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_URL}/api/v1${endpoint}`;

  console.log('[API] Fetching:', url);

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[API] Error response:', response.status, errorText);
      throw new ApiError(response.status, `API error: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[API] Response:', data);
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    console.error('[API] Network error:', error);
    throw error;
  }
}

export async function searchHospitals(params: {
  procedure: string;
  payer?: string;
  zip: string;
  radius_miles?: number;
  limit?: number;
  sort_by?: string;
}): Promise<SearchResponse> {
  const searchParams = new URLSearchParams({
    procedure: params.procedure,
    zip: params.zip,
  });

  if (params.payer) searchParams.set('payer', params.payer);
  if (params.radius_miles) searchParams.set('radius_miles', String(params.radius_miles));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.sort_by) searchParams.set('sort_by', params.sort_by);

  return fetchApi<SearchResponse>(`/search?${searchParams.toString()}`);
}

export async function suggestProcedures(query: string, limit = 10): Promise<ProcedureSuggestResponse> {
  const searchParams = new URLSearchParams({
    q: query,
    limit: String(limit),
  });

  return fetchApi<ProcedureSuggestResponse>(`/procedures/suggest?${searchParams.toString()}`);
}

export async function suggestHospitals(
  query: string,
  limit = 5,
  state?: string
): Promise<HospitalSuggestion[]> {
  const searchParams = new URLSearchParams({
    q: query,
    limit: String(limit),
  });

  if (state) searchParams.set('state', state);

  return fetchApi<HospitalSuggestion[]>(`/hospitals/suggest?${searchParams.toString()}`);
}

export async function searchHospitalsByName(
  query: string,
  limit = 10,
  state?: string,
  city?: string
): Promise<HospitalSearchResponse> {
  const searchParams = new URLSearchParams({
    q: query,
    limit: String(limit),
  });

  if (state) searchParams.set('state', state);
  if (city) searchParams.set('city', city);

  return fetchApi<HospitalSearchResponse>(`/hospitals/search?${searchParams.toString()}`);
}

export async function getHospitalDetail(
  hospitalId: string,
  procedure?: string,
  payer?: string
): Promise<HospitalDetail> {
  const searchParams = new URLSearchParams();

  if (procedure) searchParams.set('procedure', procedure);
  if (payer) searchParams.set('payer', payer);

  const queryString = searchParams.toString();
  const endpoint = `/hospitals/${hospitalId}${queryString ? `?${queryString}` : ''}`;

  return fetchApi<HospitalDetail>(endpoint);
}

export async function getAllProcedures(): Promise<AllProceduresResponse> {
  return fetchApi<AllProceduresResponse>('/procedures/all');
}

// Payer type
export interface PayerInfo {
  id: string;
  name: string;
  display_name: string;
  rate_count: number;
}

export interface PayersResponse {
  payers: PayerInfo[];
}

export async function getPayers(): Promise<PayersResponse> {
  return fetchApi<PayersResponse>('/search/payers');
}

// Auth API Functions
export async function login(credentials: LoginCredentials): Promise<AuthResponse> {
  const url = `${API_URL}/api/v1/auth/login`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Login failed' }));
    throw new ApiError(response.status, error.detail || 'Login failed');
  }

  return response.json();
}

export async function register(data: RegisterData): Promise<AuthResponse> {
  const url = `${API_URL}/api/v1/auth/register`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Registration failed' }));
    throw new ApiError(response.status, error.detail || 'Registration failed');
  }

  return response.json();
}

export async function getCurrentUser(token: string): Promise<User> {
  const url = `${API_URL}/api/v1/auth/me`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to get user');
  }

  return response.json();
}

export async function refreshToken(refreshTokenValue: string): Promise<{ access_token: string; refresh_token: string; token_type: string; expires_in: number }> {
  const url = `${API_URL}/api/v1/auth/refresh`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: refreshTokenValue }),
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to refresh token');
  }

  return response.json();
}

// Bill API Functions
export async function uploadBill(token: string, file: File): Promise<UploadedBill> {
  const url = `${API_URL}/api/v1/bills/upload`;
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Upload failed' }));
    throw new ApiError(response.status, error.detail || 'Upload failed');
  }

  return response.json();
}

export async function getBills(
  token: string,
  params?: { page?: number; page_size?: number; status?: string }
): Promise<{ bills: UploadedBill[]; total: number; page: number; page_size: number }> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.page_size) searchParams.set('page_size', String(params.page_size));
  if (params?.status) searchParams.set('status', params.status);

  const queryString = searchParams.toString();
  const url = `${API_URL}/api/v1/bills${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch bills');
  }

  return response.json();
}

export async function getBillDetail(token: string, billId: string): Promise<BillDetailResponse> {
  const url = `${API_URL}/api/v1/bills/${billId}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch bill details');
  }

  const data = await response.json();
  // Transform API response to match BillDetailResponse type
  return {
    bill: {
      id: data.id,
      filename: data.filename,
      file_type: data.file_type,
      upload_status: data.upload_status,
      ocr_status: data.ocr_status,
      analysis_status: data.analysis_status,
      provider_name: data.provider_name,
      provider_address: data.provider_address,
      service_date: data.service_date,
      account_number: data.account_number,
      total_billed: data.total_billed,
      patient_responsibility: data.patient_responsibility,
      created_at: data.created_at,
    },
    charges: data.charges || [],
    analysis: data.analysis,
    case_activation: data.case_activation,
  };
}

export async function deleteBill(token: string, billId: string): Promise<void> {
  const url = `${API_URL}/api/v1/bills/${billId}`;

  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to delete bill');
  }
}

export async function getBillStats(token: string): Promise<{
  bills_analyzed: number;
  completed_analyses: number;
  total_potential_savings: number;
  total_issues_found: number;
  disputes_sent: number;
}> {
  const url = `${API_URL}/api/v1/bills/stats`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch stats');
  }

  return response.json();
}

// Dispute Letter API Functions
export interface DisputeLetterRequest {
  letter_type: 'overcharge' | 'billing_error' | 'insurance_appeal' | 'gfe_dispute';
  patient_name?: string;
  patient_address?: string;
  error_description?: string;
  insurance_company?: string;
  policy_number?: string;
  claim_number?: string;
  denial_reason?: string;
  medical_necessity?: string;
  gfe_amount?: string;
  gfe_date?: string;
}

export interface DisputeLetter {
  id: string;
  bill_id: string;
  letter_type: string;
  title: string | null;
  content: string;
  created_at: string;
  downloaded_at: string | null;
  sent_at: string | null;
  response_received: boolean;
  outcome: string | null;
}

export interface AppealGuidance {
  bill_id: string;
  risk_tier: string;
  estimated_savings: number;
  recommended_approach: string;
  steps: {
    step_number: number;
    title: string;
    description: string;
    action_items: string[];
    tips: string[];
    timeline: string | null;
  }[];
  document_checklist: {
    required: string[];
    recommended: string[];
    optional: string[];
  };
  escalation_paths: {
    name: string;
    description: string;
    when_to_use: string;
    contact_info: string | null;
    website: string | null;
  }[];
  key_talking_points: string[];
  legal_rights: string[];
}

export async function generateDisputeLetter(
  token: string,
  billId: string,
  request: DisputeLetterRequest
): Promise<DisputeLetter> {
  const url = `${API_URL}/api/v1/bills/${billId}/letters`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Failed to generate letter' }));
    throw new ApiError(response.status, error.detail || 'Failed to generate letter');
  }

  return response.json();
}

export async function getDisputeLetters(token: string, billId: string): Promise<DisputeLetter[]> {
  const url = `${API_URL}/api/v1/bills/${billId}/letters`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch dispute letters');
  }

  return response.json();
}

export async function getDisputeLetter(token: string, billId: string, letterId: string): Promise<DisputeLetter> {
  const url = `${API_URL}/api/v1/bills/${billId}/letters/${letterId}`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch dispute letter');
  }

  return response.json();
}

export async function getAppealGuidance(token: string, billId: string): Promise<AppealGuidance> {
  const url = `${API_URL}/api/v1/bills/${billId}/guidance`;

  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new ApiError(response.status, 'Failed to fetch appeal guidance');
  }

  return response.json();
}

// Mock data for when API is unavailable
export const MOCK_SEARCH_RESPONSE: SearchResponse = {
  query: {
    procedure_interpreted: "Knee Replacement",
    procedure_codes: ["27447"],
    payer_matched: "Blue Cross",
    location: { zip: "94102", city: "San Francisco", state: "CA" },
    radius_miles: 50,
  },
  results: [
    {
      hospital_id: "11111111-1111-1111-1111-111111111111",
      hospital_name: "UCSF Medical Center",
      system_name: "UCSF Health",
      distance_miles: 2.3,
      address: "505 Parnassus Ave, San Francisco, CA 94143",
      latitude: 37.7631,
      longitude: -122.4586,
      pricing: {
        cash_price: 15000,
        cash_price_range: { min: 12750, max: 17250 },
        negotiated_rate: 45000,
        negotiated_rate_available: true,
        billing_class: "facility",
        includes_professional_fee: false,
      },
      rate_ratio: {
        ratio: 3.0,
        premium_percent: 200,
        baseline_type: "cash_price",
        baseline_value: 15000,
        interpretation: "Significant markup",
      },
      confidence: {
        tier: "high",
        score: 82,
        last_updated: "2024-01-15",
        warnings: [],
      },
      risk_score: {
        score: 7.5,
        tier: "high",
        tier_label: "High Legal Risk",
        top_drivers: ["35% of Anesthesiologists out-of-network"],
      },
    },
    {
      hospital_id: "22222222-2222-2222-2222-222222222222",
      hospital_name: "Kaiser San Francisco",
      system_name: "Kaiser Permanente",
      distance_miles: 4.1,
      address: "2425 Geary Blvd, San Francisco, CA 94115",
      latitude: 37.7833,
      longitude: -122.4400,
      pricing: {
        cash_price: 14500,
        cash_price_range: { min: 12325, max: 16675 },
        negotiated_rate: 18000,
        negotiated_rate_available: true,
        billing_class: "facility",
        includes_professional_fee: false,
      },
      rate_ratio: {
        ratio: 1.24,
        premium_percent: 24,
        baseline_type: "cash_price",
        baseline_value: 14500,
        interpretation: "Fair pricing",
      },
      confidence: {
        tier: "high",
        score: 91,
        last_updated: "2024-01-15",
        warnings: [],
      },
      risk_score: {
        score: 2.0,
        tier: "low",
        tier_label: "Safe Network",
        top_drivers: ["All staff currently In-Network"],
      },
    },
    {
      hospital_id: "33333333-3333-3333-3333-333333333333",
      hospital_name: "California Pacific Medical Center",
      system_name: "Sutter Health",
      distance_miles: 3.7,
      address: "2333 Buchanan St, San Francisco, CA 94115",
      latitude: 37.7910,
      longitude: -122.4310,
      pricing: {
        cash_price: 16000,
        cash_price_range: { min: 13600, max: 18400 },
        negotiated_rate: 32000,
        negotiated_rate_available: true,
        billing_class: "facility",
        includes_professional_fee: false,
      },
      rate_ratio: {
        ratio: 2.0,
        premium_percent: 100,
        baseline_type: "cash_price",
        baseline_value: 16000,
        interpretation: "Above typical",
      },
      confidence: {
        tier: "medium",
        score: 68,
        last_updated: "2024-01-10",
        warnings: ["Data may be incomplete"],
      },
      risk_score: {
        score: 5.5,
        tier: "medium",
        tier_label: "Moderate Risk",
        top_drivers: ["15% of surgical assistants out-of-network"],
      },
    },
  ],
  meta: {
    total_results: 3,
    returned: 3,
    baseline_info: {
      procedure: "Knee Replacement (CPT 27447)",
      regional_median: 14500,
      sample_size: 23,
    },
  },
};
