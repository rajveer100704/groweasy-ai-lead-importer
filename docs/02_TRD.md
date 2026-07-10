# Technical Requirements Document (TRD)

## GrowEasy AI Smart CSV Import — External Lead Import Engine

**Version:** 1.0  
**Author:** Engineering  
**Status:** Approved  
**Date:** 2026-07-08

---

## 1. Technology Stack

### 1.1 Frontend

| Technology | Version | Justification |
|---|---|---|
| Next.js | 15.x (App Router) | SSR/CSR flexibility, Vercel-native, fast DX |
| TypeScript | 5.x (strict mode) | Type safety, refactoring confidence |
| Tailwind CSS | 3.x | Utility-first, consistent design tokens |
| shadcn/ui | Latest | Accessible, headless UI components |
| PapaParse | 5.x | Browser-side CSV parsing, stream support |
| TanStack Table | 8.x | Virtualized, headless table for large datasets |
| React Query (TanStack Query) | 5.x | API state management, loading/error states |
| Axios | 1.x | HTTP client with interceptors |
| Framer Motion | 11.x | Minimal animations — progress steps, transitions |
| React Hook Form | 7.x | N/A (no complex forms, kept for completeness) |

### 1.2 Backend

| Technology | Version | Justification |
|---|---|---|
| Node.js | 20.x LTS | Long-term support, performance |
| Express | 4.x | Minimal, battle-tested HTTP framework |
| TypeScript | 5.x (strict mode) | Type safety end-to-end |
| Multer | 1.x | Multipart/form-data file handling |
| PapaParse | 5.x | Server-side CSV parsing, consistent with frontend |
| @google/generative-ai | Latest | Gemini API SDK |
| Zod | 3.x | Runtime schema validation for AI output and API |
| Pino | 8.x | Structured JSON logging (production-grade) |
| dotenv | 16.x | Environment variable management |
| cors | 2.x | CORS middleware |
| helmet | 7.x | HTTP security headers |
| express-rate-limit | 7.x | Rate limiting for the import endpoint |

### 1.3 Infrastructure

| Service | Purpose |
|---|---|
| Vercel | Frontend deployment (Next.js native) |
| Render | Backend deployment (Node.js, free tier) |
| GitHub | Source control, public repository |
| Docker | Local development parity (docker-compose.yml) |

---

## 2. System Constraints

| Constraint | Value |
|---|---|
| Max file size | 10 MB |
| Max rows per CSV | 1,000 (AI cost protection) |
| Batch size | 20 records per Gemini call |
| Max retry per batch | 1 (retry once on malformed JSON, then skip batch) |
| Gemini model | gemini-1.5-flash (fast, cost-effective) |
| Backend memory | Stateless — no persistence between requests |
| Request timeout | 120 seconds (covers full batch processing) |
| Rate limit | 10 requests / 15 minutes per IP |

---

## 3. TypeScript Configuration

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

All `any` types are forbidden. All AI responses are validated through Zod before use.

---

## 4. Backend Module Contracts

### 4.1 CSV Parser

**Input:** `Buffer` (raw CSV file bytes)  
**Output:** `ParsedRow[]` where `ParsedRow = Record<string, string>`  
**Behavior:**
- Trim all keys and values
- Normalize keys to lowercase with underscores
- Skip entirely empty rows
- Preserve all original columns (AI needs them all)

### 4.2 Record Normalizer

**Input:** `ParsedRow[]`  
**Output:** `NormalizedRow[]`  
**Behavior:**
- Convert all keys to lowercase, replace spaces/hyphens with underscores
- Trim whitespace from all values
- Filter rows where every value is empty string or undefined

### 4.3 Batch Builder

**Input:** `LLMInputRecord[]`, `batchSize: number`
**Output:** `LLMInputRecord[][]`
**Behavior:**
- Split into contiguous chunks of `batchSize`
- Last batch may be smaller

### 4.4 Lead Record Builder

**Input:** `NormalizedRow`
**Output:** `LLMInputRecord`
**Behavior:**
- Convert each normalized CSV row into a clean DTO for the AI
- Preserve all original columns (AI needs all context)
- Ensure all values are non-null strings
- Strip any internal normalizer metadata

### 4.5 AI Extraction Service

**Input:** `NormalizedRow[]` (one batch)  
**Output:** `CRMRecord[]`  
**Behavior:**
- Build prompt from batch
- Call Gemini
- Parse JSON response
- Validate with Zod
- Retry once on failure
- Return valid records, log failed ones

### 4.5 CRM Normalizer

**Input:** Raw AI-extracted object  
**Output:** `CRMRecord` (validated, normalized)  
**Behavior:**
- Validate enum fields (crm_status, data_source)
- Validate date format
- Validate email format
- Normalize phone number (strip spaces)
- Apply skip rule (no email AND no mobile → skip)

### 4.6 Import Summary Builder

**Input:** `CRMRecord[]` (imported), `SkippedRecord[]` (skipped)  
**Output:** `ImportSummary`  
**Behavior:**
- Count total, imported, skipped
- Attach to response

---

## 5. API Contract

### POST `/api/import`

**Request:**
```
Content-Type: multipart/form-data
Body: file (CSV, max 10MB)
```

**Response (200):**
```json
{
  "success": true,
  "summary": {
    "total": 127,
    "imported": 121,
    "skipped": 6
  },
  "records": [
    {
      "created_at": "2026-05-13T14:20:48.000Z",
      "name": "John Doe",
      "email": "john.doe@example.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876543210",
      "company": "GrowEasy",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "lead_owner": "test@gmail.com",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Client is asking to reschedule demo",
      "data_source": "",
      "possession_time": "",
      "description": ""
    }
  ],
  "skipped": [
    {
      "reason": "No email or mobile number found",
      "raw": { "Lead Name": "Unknown Person", "Source": "Manual" }
    }
  ]
}
```

**Error Responses:**

| Status | Code | Message |
|---|---|---|
| 400 | NO_FILE | No file uploaded |
| 400 | INVALID_FILE_TYPE | Only CSV files are supported |
| 400 | EMPTY_CSV | CSV file contains no records |
| 413 | FILE_TOO_LARGE | File exceeds 10MB limit |
| 500 | AI_EXTRACTION_FAILED | AI processing failed for all batches |
| 500 | INTERNAL_ERROR | Unexpected server error |

### GET `/health`

**Response (200):**
```json
{ "status": "ok", "timestamp": "2026-07-08T11:00:00Z" }
```

---

## 6. Environment Variables

### Backend

```env
PORT=3001
GEMINI_API_KEY=your_gemini_api_key_here
BATCH_SIZE=20
MAX_FILE_SIZE_MB=10
MAX_ROWS=1000
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

### Frontend

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
```

---

## 7. Security Requirements

| Requirement | Implementation |
|---|---|
| CORS | Restricted to frontend origin |
| Helmet | HTTP security headers on all responses |
| Rate limiting | 10 requests / 15 min per IP (express-rate-limit) |
| File type validation | Mimetype + extension check in Multer |
| File size limit | Multer: `limits.fileSize = 10MB` |
| No code execution | CSV parsed as data only, never eval'd |
| API key | Server-side only, never exposed to frontend |
| Input sanitization | All CSV values treated as strings, no injection surface |

---

## 8. Logging Requirements

All logs must use **Pino** in JSON format. No `console.log` anywhere in production code.

| Event | Level | Fields |
|---|---|---|
| Import request received | info | fileSize, mimeType, rowCount |
| Batch processing started | info | batchIndex, batchSize |
| Prompt generated | debug | batchIndex, promptLength |
| Batch AI response received | info | batchIndex, recordsExtracted |
| JSON validation failed (retry) | warn | batchIndex, attempt, parseError |
| Batch AI failed after retry (skipped) | error | batchIndex, error |
| Record skipped (no contact) | warn | reason, rawKeys |
| Import completed | info | total, imported, skipped, durationMs |
| Validation error | warn | field, value, reason |
| Summary generated | info | total, imported, skipped |
| Unhandled error | error | error, stack |

---

## 9. Error Handling Strategy

```
Request
  └─ Multer (file validation)
       └─ Controller
            └─ try/catch → AppError
                 └─ Error Middleware → JSON response
```

- All errors thrown as `AppError(message, statusCode, errorCode)`
- Error middleware catches and formats consistently
- AI errors do not fail the entire import; they skip the batch
- Partial results are always returned with accurate summary

---

## 10. Testing Requirements

### Backend Unit Tests (Jest + ts-jest)

| Module | Test Focus |
|---|---|
| csv/parser.service | Parses valid CSV, handles empty rows, handles quoted values |
| csv/normalizer.service | Key normalization, value trimming |
| csv/batch.service | Correct chunk sizes, handles edge counts |
| lead-record-builder.service | Row → LLMInputRecord, all values strings, no null |
| ai/prompt.service | Prompt structure, all rules included, all allowed values present |
| ai/extraction.service | Valid JSON pass, malformed JSON retry, skip on 2nd failure |
| validators/crm.validator | Enum validation, date validation, skip rule |
| utils/email | Valid/invalid email detection |
| utils/phone | Phone normalization |

### Frontend Integration Tests

| Test | Tool |
|---|---|
| Upload modal renders | React Testing Library |
| CSV preview after file selection | React Testing Library |
| Confirm button triggers API call | React Testing Library + MSW |
| Results table renders on success | React Testing Library |
| Error state renders on API failure | React Testing Library |

---

## 11. Deployment Specification

### Frontend (Vercel)

- **Framework Preset:** Next.js
- **Root Directory:** `frontend/`
- **Build Command:** `npm run build`
- **Output Directory:** `.next`
- **Environment Variables:** `NEXT_PUBLIC_API_URL`

### Backend (Render)

- **Environment:** Node.js
- **Root Directory:** `backend/`
- **Build Command:** `npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** All from section 6

---

## 12. Docker Configuration

```yaml
# docker-compose.yml
version: '3.9'
services:
  backend:
    build: ./backend
    ports:
      - "3001:3001"
    env_file:
      - ./backend/.env
  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    env_file:
      - ./frontend/.env.local
    depends_on:
      - backend
```

Two services only. No Redis, no database, no queue.
