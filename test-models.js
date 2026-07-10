/**
 * test-models.js
 * Queries Google Generative AI to list models using the provided key.
 */
const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, 'backend', '.env') });
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error('No API key found in backend/.env');
  process.exit(1);
}

console.log('Using API Key:', apiKey.substring(0, 10) + '...');
const genAI = new GoogleGenerativeAI(apiKey);

async function run() {
  try {
    // Try to list models
    // Note: listModels is not on genAI directly in some versions, but let's try direct request or simple generation with different model names.
    const modelsToTry = [
      'gemini-1.5-flash',
      'gemini-1.5-flash-latest',
      'gemini-1.5-pro',
      'gemini-pro'
    ];

    for (const modelName of modelsToTry) {
      try {
        console.log(`\nTrying model: ${modelName}...`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent('Write "hello"');
        console.log(`Success with ${modelName}! Response:`, result.response.text());
        return; // Stop on first success
      } catch (err) {
        console.error(`Failed with ${modelName}:`, err.message);
      }
    }
  } catch (e) {
    console.error('Error listing models:', e.message);
  }
}

run();
