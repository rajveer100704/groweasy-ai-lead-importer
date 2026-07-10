import { config } from '../../config';
import { RealGeminiProvider } from './real-gemini.provider';
import { MockGeminiProvider } from './mock-gemini.provider';
import { AIProvider } from './ai-provider.interface';

let provider: AIProvider | null = null;

export function getAIProvider(): AIProvider {
  if (!provider) {
    if (config.enableMockAi) {
      provider = new MockGeminiProvider();
    } else {
      provider = new RealGeminiProvider();
    }
  }
  return provider;
}

/**
 * Sends prompt to the configured AI provider.
 */
export async function generateContent(prompt: string): Promise<string> {
  const ai = getAIProvider();
  return ai.generate(prompt);
}
