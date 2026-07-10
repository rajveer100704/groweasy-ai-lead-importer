import dotenv from 'dotenv';
import path from 'path';

// Load env vars
dotenv.config();

function requireEnv(name: string, defaultValue?: string): string {
  const val = process.env[name];
  if (val !== undefined) {
    return val;
  }
  if (defaultValue !== undefined) {
    return defaultValue;
  }
  throw new Error(`Missing required environment variable: ${name}`);
}

export const config = {
  port: parseInt(requireEnv('PORT', '3001'), 10),
  geminiApiKey: requireEnv('GEMINI_API_KEY'),
  batchSize: parseInt(requireEnv('BATCH_SIZE', '20'), 10),
  maxFileSizeMb: parseInt(requireEnv('MAX_FILE_SIZE_MB', '10'), 10),
  maxRows: parseInt(requireEnv('MAX_ROWS', '1000'), 10),
  nodeEnv: requireEnv('NODE_ENV', 'development'),
  corsOrigin: requireEnv('CORS_ORIGIN', 'http://localhost:3000'),
  enableMockAi: requireEnv('ENABLE_MOCK_AI', 'false') === 'true' || requireEnv('GEMINI_API_KEY', '') === 'dummy_key_for_now',
};
export type Config = typeof config;

