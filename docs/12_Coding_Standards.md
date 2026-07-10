# Coding Standards

## GrowEasy AI Lead Importer

---

## 1. TypeScript

- **Strict mode always on.** No `any`. Use `unknown` and narrow it.
- **No type assertions (`as`)** unless provably safe and commented.
- **Prefer interfaces for object shapes,** type aliases for unions and primitives.
- **All function parameters and return types** must be explicitly typed.
- All exported functions must have TSDoc comments.

```typescript
// ✅ Good
async function parseCSV(buffer: Buffer): Promise<ParsedRow[]> { ... }

// ❌ Bad
async function parseCSV(buffer: any): Promise<any> { ... }
```

---

## 2. Single Responsibility

Every file does exactly one thing. If you need to add a second thing, create a second file.

```
✅ parser.service.ts   → ONLY parses CSV
✅ normalizer.service.ts → ONLY normalizes keys/values
✅ batch.service.ts    → ONLY splits into batches
✅ prompt.service.ts   → ONLY builds prompts

❌ csv-utils.ts        → Does parsing, normalizing, batching, AND prompting
```

---

## 3. Controllers Are Thin

Controllers do exactly three things:
1. Extract request data
2. Call service(s)
3. Return response

All business logic lives in services.

```typescript
// ✅ Correct controller
async function handleImport(req: Request, res: Response, next: NextFunction) {
  const file = req.file;
  if (!file) return next(new AppError('No file', 400, 'NO_FILE'));
  const result = await importLeads(file.buffer);
  res.json(result);
}

// ❌ Wrong — business logic in controller
async function handleImport(req: Request, res: Response) {
  const rows = parse(req.file.buffer); // should be in service
  const batches = chunk(rows, 20);    // should be in service
  // ...
}
```

---

## 4. No Hardcoded Values

All configuration goes through the `config` object from environment variables.

```typescript
// ✅ Good
const batchSize = config.batchSize;

// ❌ Bad
const batchSize = 20;
```

---

## 5. Error Handling

- Every async function that can fail must be wrapped in try/catch or use `AppError`.
- Never swallow errors.
- Never expose stack traces to the client.
- Always log with `logger.error` before re-throwing.

```typescript
// ✅ Good
try {
  const result = await geminiService.generateContent(prompt);
  return result;
} catch (err) {
  logger.error({ err, batchIndex }, 'Gemini call failed');
  throw err;
}

// ❌ Bad
const result = await geminiService.generateContent(prompt); // no error handling
```

---

## 6. Logging

- Use `logger` from `utils/logger.ts` — never `console.log`.
- Every log must have a clear `event` field.
- Log at the right level: info for milestones, warn for recoverable, error for failures.

```typescript
// ✅ Good
logger.info({ event: 'batch_completed', batchIndex, extracted: 18 });

// ❌ Bad
console.log('batch done', batchIndex);
```

---

## 7. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Files | kebab-case | `crm.mapper.ts` |
| Directories | kebab-case | `services/csv/` |
| Types/Interfaces | PascalCase | `CRMRecord`, `ParsedRow` |
| Functions | camelCase | `parseCSV`, `buildBatches` |
| Constants | UPPER_SNAKE | `CRM_STATUS_VALUES` |
| Zod schemas | PascalCase + Schema | `CRMRecordSchema` |
| React components | PascalCase | `PreviewTable` |
| Hooks | camelCase + use | `useImport`, `useCSVParser` |

---

## 8. Import Order

```typescript
// 1. Node built-ins
import path from 'path';

// 2. External packages
import express from 'express';
import { z } from 'zod';

// 3. Internal: types
import type { CRMRecord } from '../types/index.js';

// 4. Internal: modules
import { logger } from '../utils/logger.js';
import { config } from '../config.js';
```

---

## 9. No Unused Code

- No unused imports
- No unused variables
- No commented-out code blocks
- No TODO comments in submitted code
- No placeholder implementations (`return null` for a function that should work)

---

## 10. Frontend-Specific Rules

- Every React component is in its own file.
- Components receive typed props — no prop drilling more than 2 levels deep.
- All API calls go through the `services/` layer — no `fetch` or `axios` in components.
- All state management via React Query — no raw `useState` for server state.
- Loading, error, and success states handled for every async operation.

---

## 11. Pure Functions Preferred

Business logic should be in pure functions where possible. Pure functions:
- Are easy to test
- Have no side effects
- Are predictable

```typescript
// ✅ Pure — easy to test
function normalizeKey(key: string): string {
  return key.toLowerCase().trim().replace(/[\s-]+/g, '_');
}

// ⚠️ Has side effects — harder to test, must be isolated
async function extractBatch(batch: NormalizedRow[]): Promise<CRMRecord[]> {
  // calls external API — must be mocked in tests
}
```

---

## 12. ESLint Configuration

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/strict",
    "plugin:@typescript-eslint/stylistic"
  ],
  "rules": {
    "no-console": "error",
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "error",
    "@typescript-eslint/no-unused-vars": "error"
  }
}
```
