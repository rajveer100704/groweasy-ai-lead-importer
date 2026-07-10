import { AIRecord, CRMRecord, SkippedRecord, NormalizedRow } from '../types';
import { isValidEmail } from '../utils/email.util';
import { normalizePhone } from '../utils/phone.util';

interface MapResult {
  record: CRMRecord | null;
  skipped: SkippedRecord | null;
}

/**
 * Normalizes and validates the extracted AI record.
 * Strips confidence scoring and internal fields.
 * Applies the skip rule: must have email OR mobile.
 */
export function mapToCRMRecord(aiRecord: AIRecord, rawRow: NormalizedRow): MapResult {
  const email = aiRecord.email ? aiRecord.email.trim() : '';
  const mobile = aiRecord.mobile_without_country_code ? normalizePhone(aiRecord.mobile_without_country_code) : '';
  const hasEmail = isValidEmail(email);
  const hasMobile = mobile.length >= 7; // Minimal length for phone

  if (!hasEmail && !hasMobile) {
    return {
      record: null,
      skipped: {
        reason: 'Record has no valid email and no valid mobile number',
        raw: rawRow,
      },
    };
  }

  const record: CRMRecord = {
    created_at: aiRecord.created_at || '',
    name: aiRecord.name || 'Unknown',
    email,
    country_code: aiRecord.country_code || '',
    mobile_without_country_code: mobile,
    company: aiRecord.company || '',
    city: aiRecord.city || '',
    state: aiRecord.state || '',
    country: aiRecord.country || '',
    lead_owner: aiRecord.lead_owner || '',
    crm_status: aiRecord.crm_status || '',
    crm_note: aiRecord.crm_note || '',
    data_source: aiRecord.data_source || '',
    possession_time: aiRecord.possession_time || '',
    description: aiRecord.description || '',
  };

  return {
    record,
    skipped: null,
  };
}
