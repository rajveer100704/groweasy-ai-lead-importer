# Product Requirements Document (PRD)

## GrowEasy AI Lead Importer

**Version:** 1.0  
**Author:** Engineering  
**Status:** Approved for Implementation  
**Date:** 2026-07-08

---

## 1. Overview

GrowEasy is an AI-powered CRM platform trusted by 2,000+ businesses across India. Businesses receive leads from many sources beyond GrowEasy's ad platform — partner exports, Excel files, Facebook lead exports, Google Ads exports, real estate CRM exports, and manual spreadsheets.

The **GrowEasy AI Lead Importer** solves the import problem by using AI to intelligently extract CRM fields from any CSV format without requiring the user to manually map columns.

---

## 2. Goals

| Priority | Goal |
|---|---|
| P0 | Accept any valid CSV file regardless of column names |
| P0 | Preview uploaded data before AI processing |
| P0 | Use AI to extract GrowEasy CRM fields from arbitrary CSV columns |
| P0 | Return structured CRM records with import summary |
| P1 | Responsive, polished UI matching GrowEasy design language |
| P1 | Clear loading states, error messages, and skipped record reporting |
| P2 | Drag & drop upload |
| P2 | Virtualized table for large CSVs |
| P2 | Progress indicators during AI processing |

---

## 3. Non-Goals

The following are explicitly **out of scope**:

- User authentication or login
- Persistent storage / database
- Analytics or reporting dashboard
- Campaign management
- Manual field-mapping wizard
- Edit/delete of imported records
- Pagination / filtering of results (basic search only)
- Background processing / queues
- Real-time WebSocket updates
- Multi-file upload

---

## 4. User Persona

**Primary User:** GrowEasy CRM user (sales manager, marketing agency, real estate broker) who has received leads from an external source as a CSV export and wants to import them into GrowEasy CRM.

**Technical Level:** Low-to-medium. Does not understand field mapping or data schemas.

**Primary Pain:** "I have 500 leads in an Excel file. I can't get them into GrowEasy without manually entering each one."

---

## 5. User Stories

### Epic 1: Upload

- **US-01:** As a user, I can drag a CSV file onto the upload area so that I can start an import.
- **US-02:** As a user, I can click to open a file picker so that I can select a CSV from my computer.
- **US-03:** As a user, I see an error message if I upload a non-CSV file or an empty file.
- **US-04:** As a user, I can download a sample CSV so that I understand the expected format (though any format is accepted).

### Epic 2: Preview

- **US-05:** As a user, I see the name of the file I uploaded.
- **US-06:** As a user, I see the first 20 rows of my CSV in a responsive, scrollable table before any AI processing happens.
- **US-07:** As a user, I see column headers from my CSV in the preview table.
- **US-08:** As a user, I can cancel and re-upload if I selected the wrong file.

### Epic 3: Import

- **US-09:** As a user, I click "Upload File" / "Confirm Import" to trigger AI processing.
- **US-10:** As a user, I see a progress indicator while the backend processes my CSV.
- **US-11:** As a user, I see individual processing stages (Parsing → Extracting → Finalizing).

### Epic 4: Results

- **US-12:** As a user, I see all successfully imported CRM records in a responsive table.
- **US-13:** As a user, I see a summary: total records, imported, skipped.
- **US-14:** As a user, I understand why records were skipped (no email, no mobile).
- **US-15:** As a user, I can search/filter the results table.
- **US-16:** As a user, I can import another file.

---

## 6. Functional Requirements

### 6.1 Frontend

| ID | Requirement |
|---|---|
| FR-F-01 | Responsive web application (mobile + desktop) |
| FR-F-02 | Drag & drop file upload with visual feedback |
| FR-F-03 | File picker as fallback |
| FR-F-04 | Client-side CSV validation (type, non-empty) |
| FR-F-05 | Client-side CSV parsing using PapaParse (no backend call) |
| FR-F-06 | Preview table: sticky headers, horizontal + vertical scroll |
| FR-F-07 | Preview shows first 20 rows only |
| FR-F-08 | Confirm Import button triggers backend API call |
| FR-F-09 | Loading state with staged progress messages |
| FR-F-10 | Results table with sticky headers and scroll |
| FR-F-11 | Import summary: total / imported / skipped counts |
| FR-F-12 | Error display for API failures |
| FR-F-13 | "Import Another" reset action |

### 6.2 Backend

| ID | Requirement |
|---|---|
| FR-B-01 | `POST /api/import` accepts `multipart/form-data` with CSV file |
| FR-B-02 | No assumption about CSV column names |
| FR-B-03 | Parse CSV into array of record objects |
| FR-B-04 | Send records to AI in configurable batches (default: 20) |
| FR-B-05 | AI must extract all 15 CRM fields where possible |
| FR-B-06 | Skip records with no email AND no mobile number |
| FR-B-07 | Return structured JSON with records, skipped, and summary |
| FR-B-08 | File size limit: 10 MB |
| FR-B-09 | Retry failed AI batches once before marking as failed |
| FR-B-10 | Health check endpoint: `GET /health` |

### 6.3 AI Extraction Rules

| Rule | Specification |
|---|---|
| crm_status | Must be one of: GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE |
| data_source | Must be one of: leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots — or blank |
| created_at | Must be parseable by `new Date(value)` |
| Multiple emails | First in email field; rest in crm_note |
| Multiple mobiles | First in mobile field; rest in crm_note |
| crm_note | Catch-all for remarks, follow-up notes, extra contacts |
| Invalid records | Skip if no email AND no mobile |
| Line breaks | Escaped as `\n` within CSV values |

---

## 7. CRM Fields

| Field | Type | Description |
|---|---|---|
| created_at | ISO datetime string | Lead creation date |
| name | string | Full name |
| email | string | Primary email |
| country_code | string | e.g., +91 |
| mobile_without_country_code | string | Mobile number only |
| company | string | Company/organization name |
| city | string | City |
| state | string | State/province |
| country | string | Country |
| lead_owner | string | Assigned sales rep email |
| crm_status | enum | One of 4 allowed values |
| crm_note | string | Notes, extra contacts, remarks |
| data_source | enum | One of 5 allowed values or blank |
| possession_time | string | Property possession time (domain-specific) |
| description | string | Additional description |

---

## 8. Non-Functional Requirements

| NFR | Requirement |
|---|---|
| Performance | Support CSVs up to 500 rows without degradation |
| AI Latency | Batches should resolve in < 10s each under normal conditions |
| File Size | Reject files > 10 MB with clear error |
| Availability | Stateless backend, deploy on Render (auto-sleep acceptable for intern submission) |
| Browser Support | Chrome 110+, Firefox 110+, Edge 110+, Safari 16+ |
| Responsiveness | Works on viewport widths 375px to 1920px |

---

## 9. Acceptance Criteria

An implementation is considered complete when:

1. A Facebook Lead Export CSV with custom column names is correctly parsed and fields extracted.
2. A manually created spreadsheet with no standard headers is correctly handled.
3. Records missing both email and mobile are excluded from results with a skipped count.
4. Preview table displays before any API call is made.
5. Summary counts are accurate.
6. Application is hosted and accessible via public URL.
7. GitHub repository is public with setup instructions in README.
