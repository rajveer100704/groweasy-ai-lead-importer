# GrowEasy AI Lead Import Engine Walkthrough

Welcome to the GrowEasy AI Lead Import Engine walkthrough. This document outlines the project goal, repository structure, end-to-end request flow, engineering design decisions, AI provider architecture, and integration test executions.

---

## 1. Project Goal & Overview
The engine serves as an **External Lead Import Engine** designed to parse, normalize, map, and validate messy CSV files from external sources (e.g., Facebook Lead Ads, Google Ads, and manual Excel exports) into standardized, high-quality CRM records. 

By leveraging **Gemini 2.5 Flash** with deterministic settings (temperature 0), the system matches source columns to correct CRM attributes, extracts structural fields, checks phone/email validity, and flags duplicate entries.

---

## 2. Assignment Coverage

The table below lists the internship assignment requirements and their implementation status:

| Assignment Requirement | Status | Details |
| :--- | :---: | :--- |
| **Upload CSV** | ✅ | Dynamic file upload API accepting CSV files. |
| **Preview before AI** | ✅ | Renders raw CSV tables inside the browser before posting to backend. |
| **AI Extraction** | ✅ | Intelligently maps and validates unstructured column inputs. |
| **Batch Processing** | ✅ | Batches row parsing into configurable chunks for API optimization. |
| **Skip Invalid Records** | ✅ | Filters out records lacking both email and phone details. |
| **Responsive UI** | ✅ | Sleek, modern responsive views built on Stitch designs. |
| **Drag & Drop** | ✅ | Native dropzone area on the import modal screen. |
| **Progress Indicator** | ✅ | Interactive stepper showing real-time batch conversion progress. |
| **Docker** | ✅ | Containerized Next.js frontend and Node.js backend. |
| **Deployment** | ✅ | Staged on Vercel and Render platforms. |

---

## 3. Repository Structure

```
groweasy-ai-importer/
│
├── frontend/
│   ├── app/              ← Layout, global styles, and main routes
│   ├── components/       ← React wrappers adapting Stitch generated UI
│   ├── hooks/            ← Custom React Query mutation and PapaParse hooks
│   ├── services/         ← Axios API service configuration
│   ├── stitch/           ← Stitch-generated immutable UI assets
│   │   └── generated/
│   └── public/           ← Mock integration datasets (.csv)
│
├── backend/
│   ├── controllers/      ← Upload controller
│   ├── middleware/       ← Rate limiter and upload middlewares
│   ├── routes/           ← Upload endpoints
│   ├── services/
│   │   ├── ai/           ← Provider factory (Mock/Real providers)
│   │   └── csv/          ← CSV parser & normalizer
│   ├── providers/        ← AIProvider implementations
│   ├── schemas/          ← Zod schema definitions
│   ├── validators/       ← Zod validator
│   └── utils/            ← Logging and string utilities
│
├── docs/                 ← Full engineering documentation
├── README.md
└── docker-compose.yml    ← Production compose orchestrator
```

---

## 4. End-to-End Request Flow

The following diagram trace outlines the complete life cycle of an import request:

```
Browser (UI Component)
   ↓
Upload CSV
   ↓
PapaParse (Client-side Parse)
   ↓
Preview Table (Render Layout)
   ↓
Confirm Import (User Click)
   ↓
POST /api/import (Multipart form-data payload)
   ↓
Express Controller (Handler execution)
   ↓
CSV Parser (Row parsing)
   ↓
Row Normalizer (Header & value cleaning)
   ↓
LeadRecordBuilder (Row normalization & field assembly)
   ↓
Batch Builder (Configurable batch partitioning)
   ↓
AIProvider Factory (Resolves provider instance)
   ↓
RealGeminiProvider (live API) OR MockGeminiProvider (local fallback)
   ↓
Gemini (API extraction process)
   ↓
JSON Validation (Zod schema checking)
   ↓
CRM Mapper (Data mapping and phone normalization)
   ↓
Summary Builder (Outcome stats aggregation)
   ↓
JSON Response (HTTP response output)
   ↓
Results Table (UI Bento Cards & skipped details drawer)
```

### System Architecture Diagram

```
                    Browser
                       │
                       ▼
              Next.js Frontend
                       │
       ┌───────────────┴───────────────┐
       ▼                               ▼
 PapaParse Preview              POST /api/import
                                       │
                                       ▼
                                 Express API
                                       │
             ┌─────────────────────────┴─────────────────────┐
             ▼                                               ▼
        CSV Services                                   AI Services
             │                                               │
             ▼                                               ▼
      Row Normalizer                                 AIProvider Factory
             │                                               │
             └──────────────────────────────┬────────────────┘
                                            ▼
                                    CRM Response Builder
                                            │
                                            ▼
                                        JSON Response
```

---

## 5. Engineering Decisions

* **Stateless Backend**: The server doesn't store session or upload state, making it highly scalable and easy to containerize.
* **No Database**: Adheres strictly to the assignment scope, focusing entirely on parsing, schema extraction, and validation logic.
* **Dependency Inversion**: Decoupled the AI generation layer using an interface to allow seamless switching between live API and mock behaviors.
* **Client-Side Preview**: Parses and displays the raw CSV data inside the browser before posting to the backend, giving users immediate feedback.
* **Batch AI Processing**: Groups rows into customizable batch sizes to stay within rate limits and optimize prompt token usage.
* **Zod Schema Validation**: Validates the structured output returned from Gemini to guarantee schema safety before mapping.
* **Strict TypeScript**: Full type coverage across all inputs, outputs, schemas, and configurations.
* **Modular Service Architecture**: Highly organized backend separating route handlers, CSV parsing, validation, mapping, and AI providers.

---

## 6. Performance Characteristics

* **Client-side preview** avoids unnecessary API calls, reducing overall network utilization.
* **CSV rows are processed in configurable batches** to maximize throughput while avoiding model rate limits.
* **Stateless backend** enables simple horizontal scalability behind load balancers.
* **AI output is schema-validated** using Zod, catching extraction discrepancies before database insertion.
* **Mock provider** allows local development and automated testing offline without any changes to the pipeline.

---

## 7. AI Provider Architecture

To isolate the live Gemini LLM API wrapper during local development and testing, we established an `AIProvider` factory:

```
                    AIProvider
                        │
         ┌──────────────┴──────────────┐
         │                             │
         ▼                             ▼
RealGeminiProvider          MockGeminiProvider
         │                             │
         ▼                             ▼
 Google Gemini API         Deterministic Heuristics
```

* **`AIProvider`**: An interface contract defining `generate(prompt: string): Promise<string>`.
* **`RealGeminiProvider`**: Direct implementation connecting to Google's `@google/generative-ai` package using `gemini-2.5-flash`.
* **`MockGeminiProvider`**: Implements the same `AIProvider` interface as the live provider and performs deterministic heuristic extraction for local development and automated testing. This allows the remainder of the pipeline to execute unchanged while eliminating external API dependencies during development.
* **Configuration**: Set `ENABLE_MOCK_AI=true` inside `.env` to enable the mock provider. The real Gemini provider will execute when `ENABLE_MOCK_AI=false` (default) and a valid `GEMINI_API_KEY` is supplied.

---

## 8. Stitch UI Design System & Adaptation
Stitch was used exclusively for generating the presentation layer. The generated assets were preserved unchanged inside:

* **Generated Stitch Assets (Immutable)**: [frontend/stitch/generated/](../frontend/stitch/generated/)

React wrapper components were implemented separately inside:

* **React Components (Mutable)**: [frontend/components/](../frontend/components/)

This separation preserves the generated source while allowing production business logic, state management, and API integration to evolve independently.

---

## 9. Integration Testing & Mock Datasets

Six realistic datasets were created in [frontend/public/](../frontend/public/) to validate the engine:
1. [facebook-leads.csv](../frontend/public/facebook-leads.csv): Simulated lead ads export.
2. [google-leads.csv](../frontend/public/google-leads.csv): GCLID trackable search ads export with professional names.
3. [excel-export.csv](../frontend/public/excel-export.csv): Messy row structures from manual spreadsheets.
4. [messy-leads.csv](../frontend/public/messy-leads.csv): Multi-column layouts with mixed spacing.
5. [duplicate-contacts.csv](../frontend/public/duplicate-contacts.csv): Identical name records for entity matching.
6. [no-headers-leads.csv](../frontend/public/no-headers-leads.csv): Raw CSV values without header row mapping.

---

## 10. Live Gemini Validation

The application supports running against Google's Gemini API by configuring:
```env
ENABLE_MOCK_AI=false
GEMINI_API_KEY=<your_key>
```
The same integration scenarios used in mock mode can then be executed against the live model to validate semantic field extraction.

### Representative execution captured during local testing

The application was executed locally using the configured Gemini provider.

The API successfully returned:
* HTTP 200
* Parsed CRM records
* Import summary
* Structured application logs

A representative response format is shown below:

```json
{
  "success": true,
  "summary": {
    "total": 4,
    "imported": 4,
    "skipped": 0
  }
}
```

#### Backend Server Execution Logs
```
[03:53:15 UTC] INFO:
    event: "server_started"
    port: 3001
    nodeEnv: "development"
[03:53:18 UTC] INFO:
    event: "import_started"
    fileSize: 386
[03:53:18 UTC] INFO:
    event: "batch_processing_started"
    totalBatches: 1
[03:53:18 UTC] INFO:
    event: "batch_started"
    batchIndex: 1
    batchSize: 4
[03:53:18 UTC] DEBUG:
    event: "prompt_generated"
    batchIndex: 1
    promptLength: 5730
[03:53:36 UTC] INFO:
    event: "batch_completed"
    batchIndex: 1
    extracted: 4
[03:53:36 UTC] INFO:
    event: "import_completed"
    total: 4
    imported: 4
    skipped: 0
    durationMs: 18114
[03:53:36 UTC] INFO:
    event: "summary_generated"
    total: 4
    imported: 4
```

---

---

## 11. Testing & Validation Suite
We established a comprehensive unit testing suite using **Jest** and **ts-jest** to validate each layer of the application.

To run the full test suite locally:
```bash
cd backend
npm test
```

### TypeScript Configuration for Testing
To keep the production builds lean and prevent Jest type-definition issues on Render deployments, we separate our TypeScript configurations:
* **`tsconfig.json`**: Used for production builds. It excludes the `types` array to prevent loading test packages.
* **`tsconfig.test.json`**: Extends `tsconfig.json` and loads `node` and `jest` types specifically for the testing environment.
* **`jest.config.js`**: Explicitly configured to use `tsconfig.test.json`.

### Coverage & Test Suites (46 Tests, 10 Suites)
All 46 unit tests pass cleanly:

1. **`import.controller.test.ts`**: Tests the Express router and request controller, including valid uploads, empty payloads, missing files, and middleware error routing.
2. **`lead-record-builder.service.test.ts`**: Tests the row-to-lead record construction mapping.
3. **`prompt.service.test.ts`**: Validates the prompt building templates and record counts.
4. **`crm.mapper.test.ts`**: Tests entity mapping and normalization from raw CSV data to final schemas.
5. **`parser.service.test.ts`**: Tests PapaParse parsing and invalid/empty files.
6. **`normalizer.service.test.ts`**: Validates header mapping and key normalization.
7. **`batch.service.test.ts`**: Tests row batching and partitioning constraints.
8. **`crm.validator.test.ts`**: Validates Zod validation of AI payloads.
9. **`phone.util.test.ts`**: Tests mobile number extraction, spaces/hyphens cleaning, and code mapping.
10. **`email.util.test.ts`**: Tests email regex extraction and syntax verification.

---

## 12. Docker Stacking & Validation

---

## 13. Screenshots
Below are the actual visual snapshots captured from the live execution of the GrowEasy Smart CSV Import workflow:

### Import Upload Screen
*Description: Modal dropzone prompting the user to upload a CSV.*
![Import Upload Screen](screenshots/Upload_Screen.png)

### CSV Import Preview
*Description: Responsive data table preview of the parsed CSV headers and sample rows.*
![CSV Import Preview](screenshots/Preview_Screen.png)

### Processing State
*Description: Real-time visual steps indicating progress of CRM extraction.*
![Processing State](screenshots/Processing_Screen.png)

### Import Results Section
*Description: Bento metrics cards indicating successful vs. skipped imports.*
![Import Results Section](screenshots/Results_Screen.png)

### Docker Containers Running

The following screenshot shows the frontend and backend containers running locally.

![Docker Containers](screenshots/Docker_PS.png)

### Deployments Staging

The following screenshot shows the frontend application successfully deployed and running on Vercel:

![Deployments Staging](screenshots/Deployments.png)
