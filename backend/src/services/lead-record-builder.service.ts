import { NormalizedRow, LLMInputRecord } from '../types';

/**
 * Transforms a NormalizedRow into a clean LLMInputRecord DTO.
 * Removes internal processing metadata and ensures standard string values.
 */
export function buildLLMInputRecord(row: NormalizedRow): LLMInputRecord {
  const record: LLMInputRecord = {};
  
  for (const [key, val] of Object.entries(row)) {
    // Avoid double encoding or metadata leak
    if (key.startsWith('_')) {
      continue;
    }
    record[key] = val !== undefined && val !== null ? String(val) : '';
  }
  
  return record;
}

/**
 * Transforms an array of NormalizedRows into LLMInputRecords.
 */
export function buildLLMInputRecords(rows: NormalizedRow[]): LLMInputRecord[] {
  return rows.map(buildLLMInputRecord);
}
