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
  crm_status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
  crm_note: string;
  data_source: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  reason: string;
  raw: Record<string, string>;
}

export interface ImportSummary {
  total: number;
  imported: number;
  skipped: number;
  failed?: number;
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
  skipped: SkippedRecord[];
  error?: {
    code: string;
    message: string;
  };
}

export type WorkflowState =
  | 'IDLE'
  | 'FILE_SELECTED'
  | 'PREVIEW'
  | 'IMPORTING'
  | 'RESULTS'
  | 'ERROR';
