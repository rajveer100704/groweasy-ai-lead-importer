# AGENT_CONTEXT.md
# Master Context for Coding Agent — GrowEasy AI Smart CSV Import

> Read this entire document before writing a single line of code.
> Every decision, every naming convention, every architecture choice is defined here.
> The agent should never make an assumption that contradicts this document.

---

## 0. Assignment Context

This project is the GrowEasy Software Developer Internship assignment.
It will be submitted to varun@groweasy.ai.
It must be hosted publicly and the GitHub repository must be public.
Deadline: 12 July 2026.

---

## 1. What We Are Building

**GrowEasy AI Smart CSV Import — External Lead Import Engine** — an AI-powered external lead ingestion pipeline with a polished frontend.

This is not a generic CSV tool. It is one ingestion capability inside GrowEasy's existing CRM workflow. GrowEasy already generates leads from Facebook, Instagram, Google Ads, WhatsApp, and webhooks. This tool handles **external lead imports** — CSV exports from ad platforms, partner CRMs, marketing agencies, and manual spreadsheets.

The workflow:
1. User uploads a CSV (any format, any column names)
2. Frontend parses and previews the CSV locally (NO API call yet)
3. User clicks "Upload File" / "Confirm Import"
4. Backend receives CSV, parses it, batches records, calls Gemini AI
5. Gemini extracts GrowEasy CRM fields from each record
6. Backend validates, normalizes, and returns structured CRM records
7. Frontend displays results with import summary

**The AI does the field mapping. There is no manual mapping wizard.**

---

## 2. Absolute Scope Boundary

Build ONLY these things:

✅ Upload Modal (drag + file picker)
✅ CSV Preview Table (client-side PapaParse)
✅ Processing Animation
✅ Results Table (imported + skipped + summary)
✅ POST /api/import endpoint
✅ GET /health endpoint

Do NOT build:
❌ Authentication
❌ Database
❌ Analytics dashboard
❌ Campaign management
❌ Edit/delete functionality
❌ Pagination (TanStack Table virtual scroll is fine)
❌ Complex routing
❌ Background workers
❌ Redis/queue
❌ Any feature not in the functional requirements

---

## 3. Repository Structure

```
groweasy-ai-importer/              ← Root
├── docs/                          ← All documentation (already written)
│   ├── 00_Project_Goal.md
│   ├── 01_PRD.md
│   ├── 02_TRD.md
│   ├── 03_System_Architecture.md
│   ├── 04_Frontend_Design_Spec.md
│   ├── 05_Backend_Design_Spec.md
│   ├── 06_User_Flow.md
│   ├── 07_API_Contract.md
│   ├── 08_AI_Extraction_Design.md
│   ├── 09_Error_Handling.md
│   ├── 10_Testing.md
│   ├── 11_Deployment.md
│   └── 12_Coding_Standards.md
│
├── frontend/                      ← Next.js 15 App
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx               ← Single page, ImportWorkflow renders here
│   │   └── globals.css
│   ├── components/
│   │   ├── upload/
│   │   │   ├── UploadCard.tsx
│   │   │   └── DropZone.tsx
│   │   ├── preview/
│   │   │   └── PreviewTable.tsx
│   │   ├── processing/
│   │   │   └── ImportProgress.tsx
│   │   ├── results/
│   │   │   ├── ResultTable.tsx
│   │   │   ├── SkippedTable.tsx
│   │   │   └── ImportSummary.tsx
│   │   ├── common/
│   │   │   ├── StatusBadge.tsx
│   │   │   └── ErrorBanner.tsx
│   │   └── ImportWorkflow.tsx     ← Top-level state machine
│   ├── hooks/
│   │   ├── useImport.ts           ← React Query mutation for POST /api/import
│   │   └── useCSVParser.ts        ← PapaParse wrapper hook
│   ├── services/
│   │   └── import.service.ts      ← Axios API call
│   ├── types/
│   │   └── index.ts               ← All frontend types
│   ├── lib/
│   │   └── utils.ts               ← cn() and other utils
│   ├── public/
│   │   └── sample-leads.csv       ← Sample CSV for download
│   ├── .env.local.example
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── backend/                       ← Express API
│   ├── src/
│   │   ├── app.ts
│   │   ├── server.ts
│   │   ├── config.ts
│   │   ├── routes/
│   │   │   └── import.routes.ts
│   │   ├── controllers/
│   │   │   └── import.controller.ts
│   │   ├── services/
│   │   │   ├── csv/
│   │   │   │   ├── parser.service.ts
│   │   │   │   ├── normalizer.service.ts
│   │   │   │   └── batch.service.ts
│   │   │   ├── ai/
│   │   │   │   ├── prompt.service.ts
│   │   │   │   ├── gemini.service.ts
│   │   │   │   └── extraction.service.ts
│   │   │   ├── lead-record-builder.service.ts   ← NEW: NormalizedRow → LLMInputRecord
│   │   │   └── lead-import.service.ts
│   │   ├── validators/
│   │   │   └── crm.validator.ts
│   │   ├── mappers/
│   │   │   ├── crm.mapper.ts
│   │   │   └── status.mapper.ts
│   │   ├── middleware/
│   │   │   ├── upload.middleware.ts
│   │   │   └── error.middleware.ts
│   │   ├── schemas/
│   │   │   ├── crm.schema.ts
│   │   │   └── api.schema.ts
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── utils/
│   │       ├── logger.ts
│   │       ├── email.util.ts
│   │       ├── phone.util.ts
│   │       └── date.util.ts
│   ├── tests/
│   │   ├── csv/
│   │   ├── ai/
│   │   ├── validators/
│   │   └── utils/
│   ├── .env.example
│   ├── Dockerfile
│   ├── tsconfig.json
│   └── package.json
│
├── docker-compose.yml
├── AGENT_CONTEXT.md               ← This file
├── IMPLEMENTATION_PLAN.md
├── TASKS.md
└── README.md
```

---

## 4. Tech Stack (Non-Negotiable)

### Frontend
- Next.js 15 (App Router)
- TypeScript 5 (strict: true)
- Tailwind CSS 3
- shadcn/ui (use `npx shadcn@latest init`)
- PapaParse (browser CSV parsing)
- TanStack Table v8 (table rendering)
- TanStack Query v5 (API state)
- Axios (HTTP client)
- Framer Motion (subtle animations only)

### Backend
- Node.js 20 LTS
- Express 4
- TypeScript 5 (strict: true)
- Multer (file upload)
- PapaParse (server CSV parsing)
- @google/generative-ai (Gemini SDK)
- Zod (runtime validation)
- Pino (structured logging)
- cors, helmet, express-rate-limit

---

## 5. Design System

GrowEasy brand colors (from source: theme-color="#294744"):
- Primary: #294744 (deep teal-green)
- Accent/CTA: #3eb489 (mint green)
- Background: #f9fafb
- Surface: #ffffff
- Text: #111827
- Muted: #6b7280
- Border: #e5e7eb
- Success: #16a34a
- Warning: #d97706
- Danger: #dc2626

Font: Inter (matches GrowEasy's actual font)
Border radius: 8px cards, 6px buttons
Shadows: soft, low opacity

The UI should feel like it belongs inside the GrowEasy platform.
Clean, data-forward, minimal, professional. Not a marketing page.

---

## 6. CRM Record Schema

```typescript
interface CRMRecord {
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
  crm_status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE' | '';
  crm_note: string;
  data_source: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time: string;
  description: string;
}
```

---

## 7. API Contract

### POST /api/import
- Input: `multipart/form-data`, field name: `file`
- Output: `{ success: true, summary: { total, imported, skipped }, records: CRMRecord[], skipped: SkippedRecord[] }`
- Errors: See docs/07_API_Contract.md for all error codes and shapes

### GET /health
- Output: `{ status: 'ok', timestamp: string }`

---

## 8. AI Pipeline (Most Critical Section)

**The AI call is the most important part of this project. Implement it carefully.**

### Flow
1. CSV rows normalized to `NormalizedRow[]`
2. Lead Record Builder converts each row to `LLMInputRecord` (clean, consistently-shaped DTO)
3. Split into batches of 20 (`BATCH_SIZE` env var)
4. For each batch:
   a. Build prompt via `prompt.service.ts`
   b. Call Gemini via `gemini.service.ts`
   c. Parse JSON response (3 fallback strategies)
   d. Validate with Zod schema
   e. If invalid → retry ONCE
   f. If retry fails → skip batch, log error
5. CRM Normalizer strips `_confidence` fields, applies skip rule
6. Return all records + skipped + summary

### Gemini Config
```typescript
model: 'gemini-1.5-flash'
temperature: 0
responseMimeType: 'application/json'
```

### Confidence Score Technique
The prompt instructs Gemini to include `"_confidence": 0.95` in each record.
- **Why:** Forces the model to self-audit during generation → fewer hallucinations
- **Backend:** Strips `_confidence` in `crm.mapper.ts` before returning API response
- **Frontend:** Never sees this field
- See docs/08_AI_Extraction_Design.md §7.1 for full explanation

### Prompt Rules (Enforced in Prompt)
- Return JSON ONLY, no markdown
- crm_status: one of 4 allowed values or ""
- data_source: one of 5 allowed values or ""
- Multiple emails: first in email, rest in crm_note
- Multiple phones: first in mobile, rest in crm_note
- If no email AND no mobile: set `skip: true` in output
- created_at must be parseable by JS `new Date()`
- Never hallucinate values

See docs/08_AI_Extraction_Design.md for the COMPLETE prompt template.

---

## 9. Backend Implementation Rules

1. **Controllers are thin.** Only: get request data → call service → return response.
2. **All config from environment.** Never hardcode values.
3. **All async must be try/caught.**
4. **No `console.log` anywhere.** Use `logger` from `utils/logger.ts`.
5. **Lead Record Builder is a separate service.** Never build LLMInputRecord inside prompt.service.
6. **All AI output validated with Zod before use.**
7. **Strip `_confidence` in crm.mapper.ts.** Never expose it in the API response.
8. **Partial success is the goal.** Failed AI batches skip gracefully.
9. **AppError for all known errors.** Error middleware catches everything.
10. **Multer memory storage.** Never write files to disk.
11. **Stateless.** No session, no cache, no database.

---

## 10. Frontend Implementation Rules

1. **Explicit FSM. Seven named states:** `IDLE | FILE_SELECTED | PREVIEW | UPLOADING | IMPORTING | RESULTS | ERROR`.
2. **One component per state.** No boolean flag soup.
3. **No API call during preview.** PapaParse runs in browser.
4. **API call only after "Upload File" click.**
5. **All API calls through `services/import.service.ts`.**
6. **All server state through React Query.**
7. **Loading, error, success states for every async operation.**
8. **No inline styles.** Tailwind classes only.
9. **Responsive at 375px, 768px, 1024px.**
10. **Sticky table headers on both Preview and Results tables.**
11. **Import summary must show total/imported/skipped accurately.**

---

## 11. Bonus Features to Implement (Time Permitting)

In priority order:
1. Drag & drop ✅ (required)
2. Progress indicators ✅ (required)
3. Virtualized table (TanStack Virtual) — implement for >100 rows
4. Dark mode toggle — use Tailwind `dark:` variants
5. Unit tests — at minimum: parser, normalizer, batch, validator
6. Docker — `docker-compose.yml` with frontend + backend services
7. README with screenshots

---

## 12. Edge Cases to Handle

| Case | Handling |
|---|---|
| CSV with BOM character | PapaParse handles automatically |
| CSV with duplicate column names | PapaParse auto-renames (col_1, col_2) |
| CSV with all empty rows | Normalizer filters, throws EMPTY_CSV |
| CSV with only headers | Throws EMPTY_CSV |
| Quoted values with commas | PapaParse handles |
| Values with internal newlines | Escaped as `\n` in crm_note |
| Phone starting with +91 | Strip to digits only |
| Multiple phones in one cell | First in mobile, rest in crm_note |
| Date in various formats | AI converts, validates with new Date() |
| Name in all caps | Preserve as-is |
| Empty string vs null | Treat all as empty string "" |
| File > 10MB | Multer rejects, 413 response |
| Wrong file type | Multer rejects, 400 response |

---

## 13. What Good Code Looks Like in This Project

```typescript
// ✅ This is what we write

/**
 * Splits an array of normalized rows into fixed-size batches.
 * The last batch may be smaller than batchSize.
 */
export function buildBatches(
  rows: NormalizedRow[],
  batchSize: number,
): NormalizedRow[][] {
  const batches: NormalizedRow[][] = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }
  return batches;
}
```

---

## 14. Key Files to Read

Before implementing each module, read the corresponding doc:

| Implementing | Read |
|---|---|
| All backend services | docs/05_Backend_Design_Spec.md |
| Lead Record Builder | docs/05_Backend_Design_Spec.md §3.4 |
| AI prompt + confidence score | docs/08_AI_Extraction_Design.md |
| Frontend FSM | docs/04_Frontend_Design_Spec.md §2 |
| Stitch component generation | docs/04_Frontend_Design_Spec.md §8 |
| Error handling | docs/09_Error_Handling.md |
| API endpoint contract | docs/07_API_Contract.md |
| Tests | docs/10_Testing.md |
| Logging events | docs/02_TRD.md §8 |

---

## 15. Quality Bar

The finished code must look like it was written by a senior engineer:

- Every function has a clear, focused responsibility
- Types are explicit and correct everywhere
- Errors are handled gracefully at every level
- Logs are structured and meaningful
- The AI pipeline is robust (retry + partial success)
- The UI is polished and responsive
- The README is complete and professional
- The repo structure is logical and clean

This is not a "make it work" project. This is a "make it right" project.
