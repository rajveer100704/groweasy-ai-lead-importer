export type ParsedRow = Record<string, string>;
export type NormalizedRow = Record<string, string>;

/**
 * LLMInputRecord is the clean, consistently-shaped DTO sent to Gemini.
 * Built from NormalizedRow by lead-record-builder.service.ts.
 * Contains only the original CSV data — no internal metadata.
 */
export type LLMInputRecord = Record<string, string>;

export interface CRMRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CRMStatus | '';
  crm_note: string;
  data_source: DataSource | '';
  possession_time: string;
  description: string;
}

export type CRMStatus =
  | 'GOOD_LEAD_FOLLOW_UP'
  | 'DID_NOT_CONNECT'
  | 'BAD_LEAD'
  | 'SALE_DONE';

export type DataSource =
  | 'leads_on_demand'
  | 'meridian_tower'
  | 'eden_park'
  | 'varah_swamy'
  | 'sarjapur_plots';

export interface SkippedRecord {
  reason: string;
  raw: NormalizedRow;
}

export interface ImportSummary {
  total: number;
  imported: number;
  skipped: number;
  failed: number;
}

export interface ImportResponse {
  success: boolean;
  requestId?: string;
  processingTimeMs?: number;
  summary: ImportSummary;
  records: CRMRecord[];
  skippedPreview?: SkippedRecord[];
  skippedCount?: number;
  warnings?: string[];
  skipped: SkippedRecord[]; // kept for compatibility
}

export interface AIRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CRMStatus | '';
  crm_note: string;
  data_source: DataSource | '';
  possession_time: string;
  description: string;
  skip?: boolean;
  _confidence?: number;
}
