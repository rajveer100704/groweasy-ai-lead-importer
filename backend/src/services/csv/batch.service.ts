import { LLMInputRecord } from '../../types';

/**
 * Splits an array of records into fixed-size batches.
 */
export function buildBatches(
  rows: LLMInputRecord[],
  batchSize: number
): LLMInputRecord[][] {
  const batches: LLMInputRecord[][] = [];
  
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }
  
  return batches;
}
