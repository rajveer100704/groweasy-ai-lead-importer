# Implementation Plan

## GrowEasy AI Lead Importer

---

## Phase 0 — Project Setup (Start Here)

### 0.1 Create Repository Structure

```bash
mkdir groweasy-ai-importer
cd groweasy-ai-importer
git init
```

### 0.2 Create Root Files

Create: `docker-compose.yml`, `.gitignore`, `README.md` (placeholder)

### 0.3 Backend Bootstrap

```bash
mkdir backend && cd backend
npm init -y
npm install express multer papaparse @google/generative-ai zod pino cors helmet express-rate-limit dotenv
npm install --save-dev typescript ts-node nodemon @types/express @types/multer @types/node @types/cors jest ts-jest @types/jest eslint @typescript-eslint/eslint-plugin @typescript-eslint/parser
```

Create: `tsconfig.json`, `package.json` scripts, `src/app.ts`, `src/server.ts`, `src/config.ts`, `.env.example`

### 0.4 Frontend Bootstrap

```bash
mkdir ../frontend && cd ../frontend
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
npx shadcn@latest init
npx shadcn@latest add button card table badge toast progress separator
npm install papaparse @tanstack/react-table @tanstack/react-query axios framer-motion
npm install --save-dev @types/papaparse
```

Create: `.env.local.example`, update `tailwind.config.ts` with GrowEasy colors

---

## Phase 1 — Backend Core (Do This First)

### 1.1 Types

File: `backend/src/types/index.ts`

Define all shared types:
- `ParsedRow`
- `NormalizedRow`
- `CRMRecord`
- `CRMStatus`
- `DataSource`
- `SkippedRecord`
- `ImportSummary`
- `ImportResponse`
- `AppError`

### 1.2 Config

File: `backend/src/config.ts`

Load all env vars with validation. Use `requireEnv()` for required vars.

### 1.3 Logger

File: `backend/src/utils/logger.ts`

```typescript
import pino from 'pino';
export const logger = pino({ level: process.env.NODE_ENV === 'production' ? 'info' : 'debug' });
```

### 1.4 Utility Functions

Files:
- `backend/src/utils/email.util.ts` — `isValidEmail(email: string): boolean`
- `backend/src/utils/phone.util.ts` — `normalizePhone(phone: string): string`
- `backend/src/utils/date.util.ts` — `isValidDate(date: string): boolean`

### 1.5 CSV Services

Files (implement in this order):
1. `backend/src/services/csv/parser.service.ts`
2. `backend/src/services/csv/normalizer.service.ts`
3. `backend/src/services/csv/batch.service.ts`

Test each one as you build it.

### 1.6 Zod Schemas

Files:
- `backend/src/schemas/crm.schema.ts` — `CRMRecordSchema`, `AIRecordSchema`
- `backend/src/schemas/api.schema.ts` — `ImportResponseSchema`

### 1.7 Validators

File: `backend/src/validators/crm.validator.ts`

Use the Zod schemas. Export `validateAIResponse(raw: unknown): AIRecord[]`

### 1.8 Mappers

Files:
- `backend/src/mappers/status.mapper.ts` — Enum normalization
- `backend/src/mappers/crm.mapper.ts` — Apply skip rules, normalize final record

### 1.9 AI Services

Files (implement in this exact order):
1. `backend/src/services/ai/prompt.service.ts` — See docs/08_AI_Extraction_Design.md for FULL prompt template
2. `backend/src/services/ai/gemini.service.ts` — Thin wrapper around Gemini SDK
3. `backend/src/services/ai/extraction.service.ts` — Orchestrate: prompt → call → parse → validate → retry

**The prompt in prompt.service.ts is the most important thing in this project. Take time to get it right.**

### 1.10 Lead Import Orchestrator

File: `backend/src/services/lead-import.service.ts`

Compose all services: parse → normalize → batch → extract → map → summarize → return

### 1.11 Middleware

Files:
- `backend/src/middleware/upload.middleware.ts` — Multer with memory storage + validation
- `backend/src/middleware/error.middleware.ts` — Global error handler

### 1.12 Routes & Controller

Files:
- `backend/src/controllers/import.controller.ts` — Thin controller
- `backend/src/routes/import.routes.ts` — Route definitions

### 1.13 App & Server

Files:
- `backend/src/app.ts` — Express app factory
- `backend/src/server.ts` — HTTP server

### 1.14 Test Backend Manually

```bash
cd backend && npm run dev
curl -X GET http://localhost:3001/health
# Should return: { "status": "ok", "timestamp": "..." }

curl -X POST http://localhost:3001/api/import \
  -F "file=@../docs/sample.csv"
# Should return: { success: true, summary: {...}, records: [...] }
```

---

## Phase 2 — Backend Tests

Write unit tests for all services before moving to frontend.

Priority order:
1. `tests/csv/parser.service.test.ts`
2. `tests/csv/normalizer.service.test.ts`
3. `tests/csv/batch.service.test.ts`
4. `tests/validators/crm.validator.test.ts`
5. `tests/mappers/crm.mapper.test.ts`
6. `tests/ai/prompt.service.test.ts`
7. `tests/utils/email.util.test.ts`

Run: `npm test`

---

## Phase 3 — Frontend (Use Stitch First)

### 3.1 Generate Components via Stitch

Use the 4 Stitch prompts from `docs/04_Frontend_Design_Spec.md`.

Generate:
1. Upload Modal component
2. Preview Table component
3. Processing State component
4. Results Section component

Export from Stitch as React + Tailwind CSS + TypeScript components.

### 3.2 Adapt Stitch Output

Stitch generates presentational components. Convert to production-quality by:
- Adding proper TypeScript types to all props
- Removing any hardcoded/mock data
- Connecting to hooks and services
- Adding accessibility attributes (aria-labels, roles)
- Adding data-testid attributes for testing

### 3.3 Frontend Types

File: `frontend/types/index.ts`

Mirror the backend CRM types on the frontend.

### 3.4 API Service

File: `frontend/services/import.service.ts`

```typescript
import axios from 'axios';

export async function importCSV(file: File): Promise<ImportResponse> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post<ImportResponse>(
    `${process.env.NEXT_PUBLIC_API_URL}/api/import`,
    formData,
  );
  return response.data;
}
```

### 3.5 Hooks

Files:
- `frontend/hooks/useCSVParser.ts` — PapaParse wrapper, returns { rows, headers, fileName, error }
- `frontend/hooks/useImport.ts` — React Query useMutation wrapper for importCSV

### 3.6 Common Components

Files:
- `frontend/components/common/StatusBadge.tsx` — Colored badge for crm_status
- `frontend/components/common/ErrorBanner.tsx` — Red error alert

### 3.7 Upload Components

Files:
- `frontend/components/upload/DropZone.tsx` — Drag-and-drop zone with states
- `frontend/components/upload/UploadCard.tsx` — Full upload card with actions

### 3.8 Preview Components

File: `frontend/components/preview/PreviewTable.tsx`

TanStack Table, sticky header, horizontal + vertical scroll, first 20 rows only.

### 3.9 Processing Component

File: `frontend/components/processing/ImportProgress.tsx`

Staged steps with Framer Motion animations.

### 3.10 Results Components

Files:
- `frontend/components/results/ImportSummary.tsx` — Three metric cards
- `frontend/components/results/ResultTable.tsx` — CRM records table
- `frontend/components/results/SkippedTable.tsx` — Skipped records (collapsed)

### 3.11 Import Workflow (State Machine)

File: `frontend/components/ImportWorkflow.tsx`

This is the top-level component. It owns the state machine:
- `type WorkflowState = 'IDLE' | 'FILE_READY' | 'PROCESSING' | 'RESULTS' | 'ERROR'`
- Renders the correct component for each state
- Passes callbacks to children

### 3.12 Page

File: `frontend/app/page.tsx`

```tsx
import { ImportWorkflow } from '@/components/ImportWorkflow';

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <header>...</header>
      <ImportWorkflow />
    </main>
  );
}
```

### 3.13 Sample CSV

File: `frontend/public/sample-leads.csv`

```csv
created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description
2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,test@gmail.com,GOOD_LEAD_FOLLOW_UP,Client is asking to reschedule demo,,,
2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,+91,9876543211,Tech Solutions,Bangalore,Karnataka,India,test@gmail.com,DID_NOT_CONNECT,"Person was busy, will try again next week",,,
2026-05-13 14:30:15,Rajesh Patel,rajesh.patel@example.com,+91,9876543212,Startup Inc,Delhi,Delhi,India,test@gmail.com,BAD_LEAD,Not interested in our services,,,
2026-05-13 14:35:22,Priya Singh,priya.singh@example.com,+91,9876543213,Enterprise Corp,Pune,Maharashtra,India,test@gmail.com,SALE_DONE,"Deal closed, onboarding in progress",,,
```

---

## Phase 4 — Integration Testing

1. Run both frontend and backend locally
2. Test with sample-leads.csv → should import 4 records
3. Test with Facebook Ads export → AI must handle different columns
4. Test with empty CSV → should show error
5. Test with non-CSV → should show error
6. Test with file > 10MB → should show error
7. Test with record having no email/mobile → should appear in skipped

---

## Phase 5 — Polish & Bonus Features

1. Dark mode (Tailwind dark: variants)
2. Virtualized table for large CSVs (TanStack Virtual)
3. Docker setup (docker-compose.yml)
4. README with screenshots and setup instructions

---

## Phase 6 — Deployment

1. Push to GitHub (public repo)
2. Deploy backend to Render (see docs/11_Deployment.md)
3. Deploy frontend to Vercel
4. Update CORS_ORIGIN in Render to Vercel URL
5. Test production deployment with sample CSV
6. Add deployment URLs to README

---

## Phase 7 — Submission

Email to varun@groweasy.ai:
- Subject: Software Developer Intern Application — [Your Name]
- Hosted application URL
- GitHub repository URL
- Position: Software Developer Intern

---

## Implementation Notes

### AI Prompt Is King

Spend the most time on `prompt.service.ts`. The quality of CRM extraction depends entirely on prompt quality. A weak prompt = weak evaluation score.

Test the prompt manually first:
1. Open Google AI Studio
2. Paste the prompt template with sample records
3. Verify JSON output is correct
4. Refine as needed
5. THEN implement in code

### Test With Real-World CSVs

Download actual CSV exports from:
- Facebook Business Manager (Lead Ads export)
- Google Ads conversion export
- Any CRM export with non-standard column names

The AI must handle all of them. If it doesn't, fix the prompt.

### Don't Optimize Prematurely

Build it working first. Optimize (virtualization, dark mode) last.
The assignment cares about AI quality and code quality far more than micro-optimizations.
