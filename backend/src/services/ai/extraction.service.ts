import { LLMInputRecord, AIRecord } from '../../types';
import { buildExtractionPrompt } from './prompt.service';
import { generateContent } from './gemini.service';
import { parseAIResponse } from './parser.util';
import { validateAIResponse } from '../../validators/crm.validator';
import { logger } from '../../utils/logger';

/**
 * Extracts CRM records from a single batch with single-retry logic.
 */
export async function extractBatch(
  batch: LLMInputRecord[],
  batchIndex: number
): Promise<AIRecord[]> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt = buildExtractionPrompt(batch);
      logger.debug({ event: 'prompt_generated', batchIndex, promptLength: prompt.length });
      
      const rawText = await generateContent(prompt);
      const parsed = parseAIResponse(rawText);
      const validated = validateAIResponse(parsed);
      
      return validated;
    } catch (err: any) {
      logger.warn({ event: 'json_validation_failed', batchIndex, attempt, error: err.message });
      if (attempt === 2) {
        logger.error({ event: 'batch_skipped', batchIndex, error: 'Retry failed' });
        return [];
      }
    }
  }
  return []; // Unreachable but satisfies TypeScript compiler
}
