# TASKS.md — GrowEasy AI Lead Importer

## Phase 0 — Project Setup

- [x] Create root directory structure (`frontend/`, `backend/`, `docs/`)
- [ ] Initialize git repository
- [x] Create root `.gitignore` (node_modules, .env, .next, dist, coverage)
- [x] Create `docker-compose.yml` skeleton
- [x] Bootstrap backend with `npm init` + all dependencies installed
- [x] Backend `tsconfig.json` with strict mode
- [x] Backend `package.json` scripts: `dev`, `build`, `start`, `test`
- [x] Bootstrap frontend with `create-next-app` + shadcn/ui + all dependencies
- [ ] Frontend `tailwind.config.ts` with GrowEasy color tokens
- [ ] Frontend `globals.css` with CSS custom properties
- [x] Both `.env.example` / `.env.local.example` files created

## Phase 1 — Backend Core

- [x] `types/index.ts` — All shared TypeScript types
- [x] `config.ts` — Environment variable loading with `requireEnv`
- [x] `utils/logger.ts` — Pino logger instance
- [x] `utils/email.util.ts` — `isValidEmail()`
- [x] `utils/phone.util.ts` — `normalizePhone()`
- [x] `utils/date.util.ts` — `isValidDate()`
- [x] `services/csv/parser.service.ts` — `parseCSV(buffer)`
- [x] `services/csv/normalizer.service.ts` — `normalizeRows()`, `normalizeKey()`, `normalizeValue()`
- [x] `services/csv/batch.service.ts` — `buildBatches(rows, batchSize)`
- [x] `schemas/crm.schema.ts` — `CRMRecordSchema`, `AIRecordSchema`, `AIResponseSchema`
- [x] `validators/crm.validator.ts` — `validateAIResponse(raw)`
- [x] `mappers/crm.mapper.ts` — `mapToCRMRecord()` with skip logic
- [x] `services/ai/prompt.service.ts` — Full prompt template from docs/08
- [x] `services/ai/gemini.service.ts` — Thin Gemini API wrapper
- [x] `services/ai/extraction.service.ts` — Batch extraction + retry
- [x] `services/lead-import.service.ts` — Top-level orchestrator
- [x] `middleware/upload.middleware.ts` — Multer config
- [x] `middleware/error.middleware.ts` — Global error handler
- [x] `controllers/import.controller.ts` — Thin controller
- [x] `routes/import.routes.ts` — Route definitions
- [x] `app.ts` — Express app factory
- [x] `server.ts` — HTTP server entry
- [x] Manual test: `GET /health` works
- [x] Manual test: `POST /api/import` with sample.csv works
- [x] Manual test: wrong file type → 400
- [x] Manual test: empty CSV → 400

## Phase 2 — Backend Tests

- [x] `tests/csv/parser.service.test.ts`
- [x] `tests/csv/normalizer.service.test.ts`
- [x] `tests/csv/batch.service.test.ts`
- [x] `tests/validators/crm.validator.test.ts`
- [x] `tests/mappers/crm.mapper.test.ts`
- [x] `tests/ai/prompt.service.test.ts`
- [x] `tests/utils/email.util.test.ts`
- [x] All tests pass: `npm test`

## Phase 3 — Frontend

- [x] Scaffolding: Frontend setup completed
- [x] `types/index.ts` — Frontend CRM types
- [x] `lib/utils.ts` — `cn()` utility
- [x] `services/import.service.ts` — Axios API call
- [x] `hooks/useCSVParser.ts` — PapaParse wrapper hook
- [x] `hooks/useImport.ts` — React Query mutation hook
- [x] `components/common/StatusBadge.tsx`
- [x] `components/common/ErrorBanner.tsx`
- [x] `components/upload/DropZone.tsx` (idle, drag-active, file-selected, error states)
- [x] `components/upload/UploadCard.tsx`
- [x] `components/preview/PreviewTable.tsx` (TanStack Table, sticky header, scroll)
- [x] `components/processing/ImportProgress.tsx` (staged steps, Framer Motion)
- [x] `components/results/ImportSummary.tsx` (3 metric cards)
- [x] `components/results/ResultTable.tsx` (TanStack Table, CRM columns)
- [x] `components/results/SkippedTable.tsx` (collapsible)
- [x] `components/ImportWorkflow.tsx` (state machine)
- [x] `app/page.tsx` — Main page with header + ImportWorkflow
- [x] `app/layout.tsx` — Root layout with Inter font + QueryClientProvider
- [x] `public/sample-leads.csv` — Sample CSV file
- [x] Responsive check: 375px, 768px, 1024px

## Phase 4 — Integration Testing

- [x] Frontend + Backend running locally
- [x] Import sample-leads.csv → 4 records
- [x] Import Facebook Ads export → AI extracts correctly
- [x] Import Google Ads export → AI extracts correctly
- [x] Import CSV with no standard headers → AI handles
- [x] Empty CSV → error shown
- [x] Non-CSV file → error shown
- [x] Record with no email/mobile → appears in skipped

## Phase 5 — Polish

- [x] Dark mode support (Tailwind dark: variants)
- [x] Virtualized table for >100 row CSVs (TanStack Virtual)
- [x] Docker: `docker-compose.yml` with frontend + backend
- [x] Dockerfiles for both services
- [x] Complete `README.md` with setup, architecture, API docs, screenshots


## Phase 6 — Deployment

- [ ] Push all code to public GitHub repository
- [ ] Deploy backend to Render
- [ ] Verify `/health` endpoint works on Render
- [ ] Deploy frontend to Vercel
- [ ] Update CORS_ORIGIN on Render
- [ ] End-to-end test on production
- [ ] Add production URLs to README

## Phase 7 — Submission

- [ ] Review all functional requirements from assignment
- [ ] Hosted URL works and imports CSV correctly
- [ ] GitHub repo is public
- [ ] README is complete
- [ ] Email sent to varun@groweasy.ai with:
  - [ ] Hosted URL
  - [ ] GitHub URL
  - [ ] Position: Software Developer Intern
