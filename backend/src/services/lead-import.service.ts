import { ParsedRow, CRMRecord, SkippedRecord, ImportResponse } from '../types';
import { parseCSV } from './csv/parser.service';
import { normalizeRows } from './csv/normalizer.service';
import { buildLLMInputRecords } from './lead-record-builder.service';
import { buildBatches } from './csv/batch.service';
import { extractBatch } from './ai/extraction.service';
import { mapToCRMRecord } from '../mappers/crm.mapper';
import { logger } from '../utils/logger';
import { config } from '../config';

/**
 * Top level orchestrator that runs the import engine.
 */
export async function importLeads(buffer: Buffer, requestId?: string): Promise<ImportResponse> {
  const startTime = Date.now();
  logger.info({ requestId, event: 'import_started', fileSize: buffer.length });

  // 1. Parse CSV
  const parsedRows = await parseCSV(buffer);
  
  // Enforce Row limits
  const targetRows = parsedRows.slice(0, config.maxRows);
  if (parsedRows.length > config.maxRows) {
    logger.warn({ requestId, event: 'rows_truncated', total: parsedRows.length, allowed: config.maxRows });
  }

  // 2. Normalize rows
  const normalizedRows = normalizeRows(targetRows);

  // 3. Build LLM Input Records
  const llmRecords = buildLLMInputRecords(normalizedRows);

  // 4. Chunk into batches
  const batches = buildBatches(llmRecords, config.batchSize);
  
  const importedRecords: CRMRecord[] = [];
  const skippedRecords: SkippedRecord[] = [];
  const warnings: string[] = [];
  let failedCount = 0;

  logger.info({ requestId, event: 'batch_processing_started', totalBatches: batches.length });

  // 5. Process batches sequentially
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]!;
    logger.info({ requestId, event: 'batch_started', batchIndex: i + 1, batchSize: batch.length });
    
    try {
      const aiRecords = await extractBatch(batch, i + 1, requestId);
      
      // Map back to CRM records
      for (let j = 0; j < aiRecords.length; j++) {
        const aiRecord = aiRecords[j]!;
        // Need original row context for raw tracking
        const globalIndex = i * config.batchSize + j;
        const originalRow = normalizedRows[globalIndex] || {};
        
        const { record, skipped } = mapToCRMRecord(aiRecord, originalRow);
        if (record) {
          importedRecords.push(record);
        } else if (skipped) {
          skippedRecords.push(skipped);
          logger.warn({ requestId, event: 'record_skipped', reason: skipped.reason });
        }
      }
      
      logger.info({ requestId, event: 'batch_completed', batchIndex: i + 1, extracted: aiRecords.length });
    } catch (err: any) {
      logger.error({ requestId, event: 'batch_failed', batchIndex: i + 1, error: err.message });
      warnings.push(`Batch ${i + 1} failed: ${err.message}`);
      failedCount += batch.length;
    }
  }

  const durationMs = Date.now() - startTime;
  logger.info({
    requestId,
    event: 'import_completed',
    total: targetRows.length,
    imported: importedRecords.length,
    skipped: skippedRecords.length,
    failed: failedCount,
    durationMs,
  });

  const MAX_SKIPPED_PREVIEW = 50;
  const skippedPreview = skippedRecords.slice(0, MAX_SKIPPED_PREVIEW);

  return {
    success: true,
    requestId,
    processingTimeMs: durationMs,
    summary: {
      total: targetRows.length,
      imported: importedRecords.length,
      skipped: skippedRecords.length,
      failed: failedCount,
    },
    records: importedRecords,
    skippedPreview,
    skippedCount: skippedRecords.length,
    warnings,
    skipped: skippedPreview, // kept for compatibility, limited to preview size
  };
}
