import { LLMInputRecord, AIRecord } from '../../types';
import { buildExtractionPrompt } from './prompt.service';
import { generateContent } from './gemini.service';
import { parseAIResponse } from './parser.util';
import { validateAIResponse } from '../../validators/crm.validator';
import { logger } from '../../utils/logger';

const TIMEOUT_MS = 30000;
const MAX_ATTEMPTS = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`AI generation timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

/**
 * Extracts CRM records from a single batch with timeout and exponential backoff retry.
 */
export async function extractBatch(
  batch: LLMInputRecord[],
  batchIndex: number,
  requestId?: string
): Promise<AIRecord[]> {
  let lastError: any = new Error('Unknown error');
  
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const prompt = buildExtractionPrompt(batch);
      logger.debug({
        requestId,
        event: 'prompt_generated',
        batchIndex,
        promptLength: prompt.length
      });
      
      // Generate content with 30s timeout
      const rawText = await withTimeout(generateContent(prompt), TIMEOUT_MS);
      const parsed = parseAIResponse(rawText);
      const validated = validateAIResponse(parsed);
      
      return validated;
    } catch (err: any) {
      lastError = err;
      logger.warn({
        requestId,
        event: 'batch_attempt_failed',
        batchIndex,
        attempt,
        error: err.message
      });
      
      if (attempt < MAX_ATTEMPTS) {
        const backoffMs = Math.pow(2, attempt - 1) * 1000;
        logger.info({
          requestId,
          event: 'batch_retry_waiting',
          batchIndex,
          attempt,
          backoffMs
        });
        await sleep(backoffMs);
      }
    }
  }
  
  // All attempts failed
  logger.error({
    requestId,
    event: 'batch_failed_all_attempts',
    batchIndex,
    error: lastError.message
  });
  throw new Error(`Batch ${batchIndex} extraction failed: ${lastError.message}`);
}
