# System Architecture

## GrowEasy AI Smart CSV Import — External Lead Import Engine

---

## 1. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                          USER BROWSER                            │
│                                                                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Next.js Frontend (Vercel)                    │  │
│  │                                                           │  │
│  │  ┌──────────────┐  ┌─────────────────┐  ┌─────────────┐  │  │
│  │  │ Upload Modal │  │  Preview Modal  │  │Results Table│  │  │
│  │  └──────┬───────┘  └───────┬─────────┘  └──────┬──────┘  │  │
│  │         │                  │                   │          │  │
│  │         └──────────────────┴───────────────────┘          │  │
│  │                            │                              │  │
│  │              PapaParse (Browser — preview only)           │  │
│  │              React Query + Axios (import API call)        │  │
│  └────────────────────────────┬──────────────────────────────┘  │
│                               │ POST /api/import                 │
│                               │ multipart/form-data              │
└───────────────────────────────┼──────────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Express Backend (Render)                       │
│                                                                  │
│   ┌──────────────────┐                                           │
│   │ Upload Middleware │  ← Multer: type check, 10MB limit        │
│   └────────┬─────────┘                                           │
│            │ Buffer                                              │
│   ┌────────▼─────────┐                                           │
│   │    CSV Parser    │  ← PapaParse: Buffer → ParsedRow[]        │
│   └────────┬─────────┘                                           │
│            │ ParsedRow[]                                         │
│   ┌────────▼─────────┐                                           │
│   │  Row Normalizer  │  ← Lowercase keys, trim, drop empty rows  │
│   └────────┬─────────┘                                           │
│            │ NormalizedRow[]                                     │
│   ┌────────▼──────────────┐                                      │
│   │ Lead Record Builder   │  ← NormalizedRow → LLMInputRecord    │
│   └────────┬──────────────┘                                      │
│            │ LLMInputRecord[]                                    │
│   ┌────────▼─────────┐                                           │
│   │ Batch Scheduler  │  ← Split into batches of BATCH_SIZE       │
│   └────────┬─────────┘                                           │
│            │ LLMInputRecord[][] (batches)                        │
│   ┌────────▼──────────────┐                                      │
│   │    Prompt Builder     │  ← Build structured Gemini prompt    │
│   └────────┬──────────────┘                                      │
│            │ prompt string (per batch)                          │
│   ┌────────▼──────────────┐                                      │
│   │  Gemini 1.5 Flash     │  ← External AI API call             │
│   │  (External Service)   │                                      │
│   └────────┬──────────────┘                                      │
│            │ raw JSON string                                     │
│   ┌────────▼──────────────┐                                      │
│   │   JSON Validator      │  ← Zod schema parse + retry once    │
│   └────────┬──────────────┘                                      │
│            │ validated AI records                               │
│   ┌────────▼──────────────┐                                      │
│   │   CRM Normalizer      │  ← Enums, skip rule, date cleanup   │
│   └────────┬──────────────┘                                      │
│            │ { imported: CRMRecord[], skipped: SkippedRecord[] } │
│   ┌────────▼──────────────┐                                      │
│   │  Summary Generator    │  ← Count totals                     │
│   └────────┬──────────────┘                                      │
│            │ ImportResponse                                      │
└────────────┼─────────────────────────────────────────────────────┘
             │ JSON Response
             ▼
        Results Table (Frontend)
```

---

## 2. Component Responsibilities

### 2.1 Frontend Components

| Component | Responsibility |
|---|---|
| `UploadCard` | Drag-and-drop zone, file picker, file validation |
| `PreviewTable` | Renders raw CSV rows via TanStack Table (no AI) |
| `ImportProgress` | Staged progress during backend processing |
| `ResultTable` | Renders extracted CRM records |
| `ImportSummary` | Shows total/imported/skipped counts |
| `useImport` hook | React Query mutation for POST /api/import |
| `useCSVParser` hook | PapaParse browser-side CSV parsing |

### 2.2 Backend Modules

| Module | Responsibility |
|---|---|
| `import.controller` | Thin controller — orchestrates service calls only |
| `csv/parser.service` | Converts Buffer → ParsedRow[] via PapaParse |
| `csv/normalizer.service` | Normalizes keys (lowercase+underscore) and trims values |
| `csv/batch.service` | Splits records into fixed-size batches |
| `lead-record-builder.service` | Converts NormalizedRow → clean LLMInputRecord for Gemini |
| `ai/prompt.service` | Builds structured Gemini prompt from LLMInputRecord[] batch |
| `ai/gemini.service` | Single point of contact with Gemini SDK |
| `ai/extraction.service` | Orchestrates AI call + JSON parse + retry logic |
| `validators/crm.validator` | Zod schema validation of AI JSON output |
| `mappers/crm.mapper` | Maps validated AI record → CRMRecord, applies skip rule |
| `mappers/status.mapper` | Normalizes and validates enum fields |
| `utils/email` | Email validation helpers |
| `utils/phone` | Phone normalization helpers |
| `utils/dates` | Date parsing and validation |
| `utils/logger` | Pino structured logger instance |
| `middleware/upload` | Multer config — memory storage, type + size validation |
| `middleware/error` | Global error handler — formats AppError into JSON response |

---

## 3. Request Flow — Detailed Pipeline

```
Browser
  │
  │  User drops / selects CSV file
  ▼
PapaParse (Browser)
  │  Parses locally → preview only, NO API call
  ▼
Preview Table rendered
  │
  │  User clicks "Upload File" / "Confirm Import"
  ▼
POST /api/import  (multipart/form-data)
  │
  ▼
Upload Middleware (Multer)
  │  Validates: mimetype=text/csv, extension=.csv, size≤10MB
  │  Stores in memory (never writes to disk)
  ▼
CSV Parser  (PapaParse server-side)
  │  Buffer → ParsedRow[]  (header: true, skipEmptyLines: true)
  ▼
Row Normalizer
  │  Keys → lowercase_with_underscores
  │  Values → trimmed strings
  │  Drops rows where ALL values are empty
  ▼
Lead Record Builder  ← NEW INDEPENDENT SERVICE
  │  NormalizedRow → LLMInputRecord
  │  Selects and structures fields for optimal LLM understanding
  │  Removes internal metadata, ensures consistent shape
  ▼
Batch Scheduler
  │  LLMInputRecord[] → LLMInputRecord[][] (chunks of BATCH_SIZE)
  │  Processes batches sequentially
  ▼
Prompt Builder  (per batch)
  │  Injects: system instructions, CRM schema, allowed values,
  │           extraction rules, numbered input records
  ▼
Gemini 1.5 Flash  (external API, temperature=0)
  │  Returns: raw JSON string
  ▼
JSON Validator
  │  Strategy 1: Direct JSON.parse
  │  Strategy 2: Extract from markdown code block
  │  Strategy 3: Find first { } object
  │  → Zod schema validation
  │  → If invalid: retry once with same prompt
  │  → If retry fails: skip batch, log error, continue
  ▼
CRM Normalizer
  │  Strip _confidence fields from AI output
  │  Validate enum fields (crm_status, data_source)
  │  Apply skip rule: no email AND no mobile → skipped[]
  │  Normalize phone numbers, dates
  ▼
Summary Generator
  │  { total, imported, skipped }
  ▼
Import Response  →  Frontend Results Table
```

---

## 4. Deployment Architecture

```
GitHub Repository
    │
    ├── /frontend  ──► Vercel (auto-deploy on push to main)
    │                   URL: https://groweasy-importer.vercel.app
    │
    └── /backend   ──► Render (auto-deploy on push to main)
                        URL: https://groweasy-ai-lead-importer.onrender.com
```

### Environment Isolation

```
Development:
  Frontend: http://localhost:3000
  Backend:  http://localhost:3001
  AI:       Gemini API (same key)

Production:
  Frontend: Vercel
  Backend:  Render
  AI:       Gemini API (production key)
```

---

## 5. Key Design Decisions

### Decision 1: No Database

**Rationale:** The assignment does not require persistence. Each import is a stateless operation. Adding a database would increase complexity, cost, and maintenance without any benefit to the assignment requirements.

### Decision 2: Browser-Side CSV Parsing

**Rationale:** The assignment explicitly states "No AI processing should happen yet" on preview. By parsing in the browser with PapaParse, we avoid an unnecessary API call, reduce backend load, and make the preview feel instant.

### Decision 3: AI Provider Abstraction

**Rationale:** The `gemini.service.ts` is the only file that knows about the Gemini SDK. All other code calls `extraction.service.ts` which calls `gemini.service.ts`. This means we could swap to OpenAI or Claude by only changing one file.

### Decision 4: Batch Size of 20

**Rationale:** Balances cost (fewer tokens per call vs. overhead per call), accuracy (LLMs are less accurate on very large batches), and resilience (if one batch fails, only 20 records are retried, not 100).

### Decision 5: Retry Once, Then Skip

**Rationale:** Infinite retries create cost explosions and latency. One retry covers transient Gemini issues. If the second attempt fails, we skip the batch, return partial results, and report accurate summary counts. Partial success is better than total failure.

### Decision 6: Zod for AI Output Validation

**Rationale:** AI outputs are inherently unpredictable. We cannot trust the model to return perfect JSON every time. Zod provides runtime validation that catches schema violations before they reach the frontend.

### Decision 7: Domain-Driven Module Names

**Rationale:** Module names reflect the business domain (`lead-import`, `lead-extraction`, `crm-normalizer`) rather than technical layers. This makes the codebase readable to anyone familiar with the GrowEasy CRM domain.

### Decision 8: Lead Record Builder as an Independent Service

**Rationale:** Separating `lead-record-builder.service.ts` from `prompt.service.ts` keeps each module focused. The record builder converts a raw normalized row into a clean, consistently shaped `LLMInputRecord` — a well-defined DTO for AI input. The prompt builder then only has to know how to format those DTOs into a Gemini prompt, not how to normalize raw CSV data. This separation also makes the prompt builder independently testable without CSV fixture data.

---

## 6. Sequence Diagram — Full Import Flow

```
Browser          Frontend         Backend          Gemini
  │                │                │                │
  │  drop CSV      │                │                │
  │─────────────►  │                │                │
  │                │ PapaParse      │                │
  │                │ (browser)      │                │
  │  show preview  │                │                │
  │◄───────────────│                │                │
  │                │                │                │
  │  click Confirm │                │                │
  │─────────────►  │                │                │
  │                │ POST /import   │                │
  │                │───────────────►│                │
  │  loading       │                │                │
  │◄───────────────│                │ parse+batch    │
  │                │                │────────────    │
  │                │                │               ←│
  │                │                │                │
  │                │                │  batch 1 prompt│
  │                │                │───────────────►│
  │                │                │◄───────────────│
  │                │                │  validate+map  │
  │                │                │────────────    │
  │                │                │                │
  │                │                │  batch 2 prompt│
  │                │                │───────────────►│
  │                │                │◄───────────────│
  │                │                │  ... repeat    │
  │                │                │                │
  │                │◄───────────────│                │
  │                │  ImportResponse│                │
  │  show results  │                │                │
  │◄───────────────│                │                │
```
