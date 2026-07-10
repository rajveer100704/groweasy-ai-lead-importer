# GrowEasy AI Lead Importer

> AI-powered CSV importer that intelligently extracts CRM lead information from any CSV format.

Built for the GrowEasy Software Developer Internship Assignment.

---

## Architecture

The system decouples the client-side validation and parsing from the AI parsing pipeline.

### System Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant FE as Next.js Frontend
    participant BE as Express Backend
    participant AI as Gemini AI Provider

    User->>FE: Upload CSV (e.g. facebook-leads.csv)
    FE->>FE: Local PapaParse Preview & Validate
    User->>FE: Confirm and Trigger Import
    FE->>BE: POST /api/import (multipart/form-data)
    BE->>BE: Parse CSV & Batch Rows (Size: 20)
    BE->>AI: generateContent(prompt + batched records)
    AI-->>BE: Valid JSON Response
    BE->>BE: Zod Validate & CRM Normalize
    BE-->>FE: Return Standardized CRM Records & Summary
    FE->>User: Display Metric Bento Cards & Clean Table Results
```

### Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, TanStack Table, React Query |
| **Backend** | Node.js 20, Express, TypeScript, Multer, PapaParse |
| **AI** | Google Gemini 2.5 Flash |
| **Validation** | Zod |
| **Logging** | Pino |
| **Deployment** | Vercel (frontend), Render (backend) |

---

## Quick Start

### 1. Prerequisite Environment Configuration

Create a `.env` file under the `/backend` directory:
```env
PORT=3001
GEMINI_API_KEY=your_gemini_api_key_here
ENABLE_MOCK_AI=true
```
> **Mock Mode**: Setting `ENABLE_MOCK_AI=true` runs the `MockGeminiProvider` using a local heuristic parser that cleans names and structures files without reaching the Google Gemini API. Perfect for offline development.

### 2. Manual Installation & Startup

Run the backend and frontend separately:

```bash
# Start Backend
cd backend
npm install
npm run dev

# Start Frontend
cd frontend
npm install
npm run dev
```

---

## Folder Structure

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

## Features

* **Drag-and-Drop Dropzone**: Sleek file upload area built from Stitch-generated wireframes.
* **Client-Side CSV Preview**: View raw CSV rows and columns locally inside the browser before processing.
* **AI Field Extraction**: Automatically match source headers to CRM fields using semantic reasoning.
* **Phone Normalization**: Auto-resolves country codes, removes whitespace, and strips country prefixes.
* **Skip Rule**: Skips invalid records lacking both email and mobile numbers.
* **Bento Stats Cards**: Instantly view success rates, parsed rows, and skipped count.
* **Skipped Drawer**: Toggle a drawer to inspect reasons why records were skipped.
* **Robust Mock Mode**: Switch to mock provider for offline local testing.

---

## API

### POST `/api/import`

Import a CSV file and extract CRM records.
```bash
curl -X POST http://localhost:3001/api/import \
  -F "file=@frontend/public/facebook-leads.csv;type=text/csv"
```

### Example Response

The following example illustrates the response format returned by the API:
```json
{
  "success": true,
  "summary": { "total": 4, "imported": 4, "skipped": 0 },
  "records": [
    {
      "name": "Rahul Sharma",
      "email": "rahul@gmail.com",
      "country_code": "+91",
      "mobile_without_country_code": "9876543210",
      "crm_status": "GOOD_LEAD_FOLLOW_UP",
      "crm_note": "Source: Facebook Ads. Real Estate Campaign."
    }
  ],
  "skipped": []
}
```

---

## Docker

Spin up the entire system locally:
```bash
# Clean volumes, build, and launch
docker compose down -v
docker compose up --build
```
* **Frontend**: `http://localhost:3000`
* **Backend**: `http://localhost:3001`

---

## Deployment

The system is deployed and live at the following staging targets:
* **Frontend (Vercel)**: [https://groweasy-importer.vercel.app](https://groweasy-importer.vercel.app)
* **Backend API (Render)**: [https://groweasy-importer-api.onrender.com](https://groweasy-importer-api.onrender.com)

---

## Walkthrough

For a complete breakdown of code design, provider abstractions, integration testing details, and performance metrics, please see the [Walkthrough Document](docs/13_Walkthrough.md).

To run unit tests:
```bash
cd backend && npm test
```

---

## Screenshots

*Screenshots demonstrating the drag-and-drop dropzone, CSV preview table, processing stages, and metrics card outputs are stored inside the `docs/screenshots/` folder.*