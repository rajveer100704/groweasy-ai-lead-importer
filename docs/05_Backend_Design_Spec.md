# Backend Design Specification

## GrowEasy AI Smart CSV Import — External Lead Import Engine

---

## 1. Module Architecture

```
backend/
├── src/
│   ├── app.ts                          ← Express app factory
│   ├── server.ts                       ← HTTP server entry point
│   │
│   ├── routes/
│   │   └── import.routes.ts            ← Route definitions
│   │
│   ├── controllers/
│   │   └── import.controller.ts        ← Thin controller (orchestration only)
│   │
│   ├── services/
│   │   ├── csv/
│   │   │   ├── parser.service.ts       ← Buffer → ParsedRow[]
│   │   │   ├── normalizer.service.ts   ← Key/value normalization
│   │   │   └── batch.service.ts        ← Chunking into batches
│   │   │
│   │   ├── ai/
│   │   │   ├── prompt.service.ts       ← Build Gemini prompt from LLMInputRecord[]
│   │   │   ├── gemini.service.ts       ← Call Gemini API (single contact point)
│   │   │   └── extraction.service.ts   ← Orchestrate AI + JSON parse + retry
│   │   │
│   │   ├── lead-record-builder.service.ts  ← NormalizedRow → LLMInputRecord
│   │   └── lead-import.service.ts      ← Top-level orchestrator
│   │
│   ├── validators/
│   │   └── crm.validator.ts            ← Zod schemas + validation fns
│   │
│   ├── mappers/
│   │   ├── crm.mapper.ts               ← AI output → CRMRecord
│   │   └── status.mapper.ts            ← Enum normalization
│   │
│   ├── middleware/
│   │   ├── upload.middleware.ts         ← Multer config
│   │   └── error.middleware.ts         ← Global error handler
│   │
│   ├── schemas/
│   │   ├── crm.schema.ts               ← CRMRecord Zod schema
│   │   └── api.schema.ts               ← ImportResponse Zod schema
│   │
│   ├── types/
│   │   └── index.ts                    ← All shared TypeScript types
│   │
│   └── utils/
│       ├── logger.ts                   ← Pino instance
│       ├── email.util.ts               ← Email validation
│       ├── phone.util.ts               ← Phone normalization
│       └── date.util.ts                ← Date parsing/validation
│
├── tests/
│   ├── csv/
│   │   ├── parser.service.test.ts
│   │   ├── normalizer.service.test.ts
│   │   └── batch.service.test.ts
│   ├── services/
│   │   └── lead-record-builder.service.test.ts
│   ├── ai/
│   │   ├── prompt.service.test.ts
│   │   └── extraction.service.test.ts
│   ├── validators/
│   │   └── crm.validator.test.ts
│   └── utils/
│       ├── email.util.test.ts
│       └── phone.util.test.ts
│
├── .env.example
├── Dockerfile
├── package.json
└── tsconfig.json
```

---

## 2. Types Specification

```typescript
// types/index.ts

export type ParsedRow = Record<string, string>;
export type NormalizedRow = Record<string, string>;

/**
 * LLMInputRecord is the clean, consistently-shaped DTO sent to Gemini.
 * Built from NormalizedRow by lead-record-builder.service.ts.
 * Contains only the original CSV data — no internal metadata.
 */
export type LLMInputRecord = Record<string, string>;

export interface CRMRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CRMStatus | '';
  crm_note: string;
  data_source: DataSource | '';
  possession_time: string;
  description: string;
}

export type CRMStatus =
  | 'GOOD_LEAD_FOLLOW_UP'
  | 'DID_NOT_CONNECT'
  | 'BAD_LEAD'
  | 'SALE_DONE';

export type DataSource =
  | 'leads_on_demand'
  | 'meridian_tower'
  | 'eden_park'
  | 'varah_swamy'
  | 'sarjapur_plots';

export interface SkippedRecord {
  reason: string;
  raw: NormalizedRow;
}

export interface ImportSummary {
  total: number;
  imported: number;
  skipped: number;
}

export interface ImportResponse {
  success: true;
  summary: ImportSummary;
  records: CRMRecord[];
  skipped: SkippedRecord[];
}

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
```

---

## 3. Service Implementation Guide

### 3.1 parser.service.ts

```typescript
// Responsibility: Convert CSV buffer to array of row objects
// Input:  Buffer
// Output: ParsedRow[]

async function parseCSV(buffer: Buffer): Promise<ParsedRow[]>
```

- Use PapaParse with `header: true`, `skipEmptyLines: true`
- Return `ParsedRow[]` — each row is a flat key-value map
- Throw `AppError('EMPTY_CSV', 400, 'EMPTY_CSV')` if result is empty

---

### 3.2 normalizer.service.ts

```typescript
// Responsibility: Normalize keys and values in each row
// Input:  ParsedRow[]
// Output: NormalizedRow[]

function normalizeRows(rows: ParsedRow[]): NormalizedRow[]
function normalizeKey(key: string): string  // lowercase + underscore
function normalizeValue(value: string): string  // trim whitespace
```

Key normalization rules:
- Lowercase all keys
- Replace spaces and hyphens with underscores
- Trim leading/trailing whitespace
- Example: `"Lead Name "` → `"lead_name"`

---

### 3.3 batch.service.ts

```typescript
// Responsibility: Split rows into fixed-size batches
// Input:  LLMInputRecord[], batchSize: number
// Output: LLMInputRecord[][]

function buildBatches(rows: LLMInputRecord[], batchSize: number): LLMInputRecord[][]
```

- Pure function, no side effects
- Last batch may be smaller than batchSize
- Never mutates input array

---

### 3.4 lead-record-builder.service.ts

```typescript
// Responsibility: Convert a NormalizedRow into a clean LLMInputRecord for AI input
// Input:  NormalizedRow
// Output: LLMInputRecord
//
// This is an INDEPENDENT service — it sits between the normalizer and the batch builder.
// Its job is to produce a consistently-shaped, clean object that is optimal for
// LLM understanding. It does NOT do any CRM field mapping (that is Gemini's job).
//
// Specifically it:
//   - Removes any internal processing metadata added by the normalizer
//   - Ensures all values are strings (never null/undefined)
//   - Preserves ALL original CSV columns so the AI has full context

function buildLLMInputRecord(row: NormalizedRow): LLMInputRecord
function buildLLMInputRecords(rows: NormalizedRow[]): LLMInputRecord[]
```

**Why this is separate from prompt.service.ts:**
The prompt builder should only know how to format records into a prompt string.
The record builder should only know how to normalize a CSV row for AI consumption.
Keeping them separate makes each independently testable with simple unit tests.

---

### 3.4 prompt.service.ts

```typescript
// Responsibility: Build the Gemini prompt for a batch of records
// Input:  NormalizedRow[]
// Output: string (the full prompt)

function buildExtractionPrompt(records: NormalizedRow[]): string
```

See `08_Prompt_Engineering.md` for the full prompt template.

---

### 3.5 gemini.service.ts

```typescript
// Responsibility: Single point of contact with Gemini API
// Input:  prompt: string
// Output: string (raw model text response)

async function generateContent(prompt: string): Promise<string>
```

- Wraps `@google/generative-ai` SDK
- Sets temperature: 0 (deterministic extraction)
- Sets model: `gemini-1.5-flash`
- Throws `AppError` on API failure
- No retry logic here — retry is in extraction.service.ts

---

### 3.6 extraction.service.ts

```typescript
// Responsibility: Orchestrate AI extraction for one batch with retry
// Input:  NormalizedRow[] (one batch)
// Output: CRMRecord[]

async function extractBatch(
  batch: NormalizedRow[],
  batchIndex: number,
): Promise<CRMRecord[]>
```

Algorithm:
1. Build prompt
2. Call `gemini.service.generateContent(prompt)`
3. Parse JSON from response
4. Validate with Zod
5. If step 3 or 4 fails → retry once
6. If retry fails → log error, return `[]`
7. Return validated records

---

### 3.7 crm.validator.ts

```typescript
// Zod schema for a single AI-extracted CRM record
export const CRMRecordSchema = z.object({
  created_at: z.string(),
  name: z.string(),
  email: z.string(),
  country_code: z.string(),
  mobile_without_country_code: z.string(),
  company: z.string(),
  city: z.string(),
  state: z.string(),
  country: z.string(),
  lead_owner: z.string(),
  crm_status: z.enum([...CRM_STATUSES]).or(z.literal('')),
  crm_note: z.string(),
  data_source: z.enum([...DATA_SOURCES]).or(z.literal('')),
  possession_time: z.string(),
  description: z.string(),
});

// Validate array of AI records
function validateAIResponse(raw: unknown): CRMRecord[]
```

---

### 3.8 crm.mapper.ts

```typescript
// Responsibility: Apply skip rules, extract, normalize final CRMRecord
// Input:  CRMRecord (raw from validator)
// Output: { record: CRMRecord | null, skipped: SkippedRecord | null }

function mapToCRMRecord(
  raw: CRMRecord,
  originalRow: NormalizedRow,
): { record: CRMRecord | null; skipped: SkippedRecord | null }
```

Skip rule:
- If `email === ''` AND `mobile_without_country_code === ''` → skip
- Return `{ record: null, skipped: { reason: '...', raw: originalRow } }`

---

### 3.9 lead-import.service.ts (Top-level Orchestrator)

```typescript
// Responsibility: Full import pipeline
// Input:  Buffer (CSV file)
// Output: ImportResponse

async function importLeads(fileBuffer: Buffer): Promise<ImportResponse>
```

Algorithm:
```
1. parseCSV(buffer)          → ParsedRow[]
2. normalizeRows(rows)       → NormalizedRow[]
3. buildBatches(rows, size)  → NormalizedRow[][]
4. for each batch:
     extractBatch(batch)     → CRMRecord[]
   accumulate all records
5. for each record:
     mapToCRMRecord(record)  → { record, skipped }
6. buildSummary(imported, skipped)
7. return ImportResponse
```

---

## 4. Controller

```typescript
// import.controller.ts
// THIN. All business logic stays in services.

async function handleImport(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const file = req.file;
  if (!file) throw new AppError('No file uploaded', 400, 'NO_FILE');

  const result = await importLeads(file.buffer);
  res.json(result);
}
```

---

## 5. Middleware

### 5.1 upload.middleware.ts

```typescript
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new AppError('Only CSV files are supported', 400, 'INVALID_FILE_TYPE'));
    }
  },
});
```

### 5.2 error.middleware.ts

```typescript
function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: { code: err.errorCode, message: err.message },
    });
    return;
  }
  // Handle Multer errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        success: false,
        error: { code: 'FILE_TOO_LARGE', message: 'File exceeds 10MB limit' },
      });
      return;
    }
  }
  // Unexpected errors
  logger.error({ err }, 'Unhandled error');
  res.status(500).json({
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  });
}
```

---

## 6. App & Server

### app.ts

```typescript
export function createApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: process.env.CORS_ORIGIN }));
  app.use(express.json());
  app.use(rateLimiter);
  app.use('/api', importRouter);
  app.get('/health', (_, res) => res.json({ status: 'ok' }));
  app.use(errorHandler);
  return app;
}
```

### server.ts

```typescript
const app = createApp();
const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => logger.info({ port: PORT }, 'Server started'));
```

---

## 7. Configuration

```typescript
// All configuration from environment variables
export const config = {
  port: Number(process.env.PORT ?? 3001),
  geminiApiKey: requireEnv('GEMINI_API_KEY'),
  batchSize: Number(process.env.BATCH_SIZE ?? 20),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB ?? 10),
  maxRows: Number(process.env.MAX_ROWS ?? 1000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV ?? 'development',
} as const;

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required env variable: ${key}`);
  return value;
}
```
