import { AIResponseSchema } from '../schemas/crm.schema';
import { AIRecord } from '../types';

/**
 * Validates AI JSON output using Zod schema.
 */
export function validateAIResponse(raw: unknown): AIRecord[] {
  const parsed = AIResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`AI response validation failed: ${parsed.error.message}`);
  }
  return parsed.data.records;
}
