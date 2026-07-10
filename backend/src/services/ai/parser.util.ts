import { validateAIResponse } from '../../validators/crm.validator';
import { AIRecord } from '../../types';

export function parseAIResponse(rawText: string): unknown {
  // Strategy 1: Direct JSON parse
  try {
    return JSON.parse(rawText);
  } catch (err) {
    // Strategy 2: Extract JSON from markdown code blocks
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch && jsonMatch[1]) {
      try {
        return JSON.parse(jsonMatch[1].trim());
      } catch (err2) {
        // continue
      }
    }
    
    // Strategy 3: Find first { ... } block
    const objectMatch = rawText.match(/\{[\s\S]*\}/);
    if (objectMatch && objectMatch[0]) {
      try {
        return JSON.parse(objectMatch[0].trim());
      } catch (err3) {
        // continue
      }
    }
    throw new Error('Could not parse AI response as JSON');
  }
}
