# User Flow

## GrowEasy AI Lead Importer

---

## 1. Complete User Journey

```
┌─────────────────────────────────────────────────────────────────┐
│  Step 1: ARRIVE                                                 │
│                                                                 │
│  User opens the application URL.                               │
│  Sees the Import Leads via CSV card.                           │
│  Reads the helper text.                                        │
│  Optionally downloads the Sample CSV.                          │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 2: UPLOAD (Method A — Drag & Drop)                       │
│                                                                 │
│  User drags CSV file from file explorer.                       │
│  Drop zone highlights green (drag-active state).               │
│  User drops the file.                                          │
│  Client validates: type = .csv, size ≤ 10MB.                  │
│  If invalid → show error (red border + message).               │
│  If valid → PapaParse runs in browser.                         │
└──────────────────────────────┬──────────────────────────────────┘
                               │
                    ┌──────────┴──────────┐
                    │  Method B: Browse   │
                    │  User clicks area   │
                    │  File picker opens  │
                    │  User selects CSV   │
                    │  Same validation    │
                    └──────────┬──────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 3: PREVIEW                                                │
│                                                                 │
│  UI transitions to Preview state.                              │
│  Shows: filename + row count.                                  │
│  Shows: first 20 rows in scrollable table.                     │
│  User reviews the data.                                        │
│  User can:                                                     │
│    → Click Cancel (returns to Upload state)                    │
│    → Click "Upload File" (proceeds to import)                  │
│                                                                 │
│  NO API CALL HAS BEEN MADE YET.                                │
└──────────────────────────────┬──────────────────────────────────┘
                               │ User clicks "Upload File"
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│  Step 4: PROCESSING                                             │
│                                                                 │
│  Frontend sends POST /api/import with the CSV file.            │
│  UI shows the processing animation.                            │
│  Stage indicators advance:                                     │
│    ✓ Parsing CSV                                               │
│    ✓ Preparing Records                                         │
│    ● Extracting CRM Fields  (active)                           │
│    ○ Finalizing Import      (pending)                          │
│                                                                 │
│  Backend processes asynchronously.                             │
│  Frontend waits for API response.                              │
└──────────────────────────────┬──────────────────────────────────┘
                               │ API responds
                    ┌──────────┴──────────┐
                    │  Success            │  Error
                    │                     │
                    ▼                     ▼
┌────────────────────────────────────────────────────────────────┐
│  Step 5A: RESULTS                    Step 5B: ERROR            │
│                                                                 │
│  Summary cards appear:               Red error banner appears.  │
│    Total: 127                        Message: "Import failed.   │
│    Imported: 121                      Please try again."        │
│    Skipped: 6                        [Try Again] button shown.  │
│                                                                 │
│  Results table shows CRM records.   User can retry or re-upload.│
│                                                                 │
│  Skipped section (collapsed):                                   │
│    6 records skipped                                            │
│    Reason: No email or mobile                                   │
│                                                                 │
│  "Import Another File" button shown.                           │
└────────────────────────────────────────────────────────────────┘
                               │ User clicks Import Another
                               ▼
                        Returns to Step 1
```

---

## 2. State Machine

```
IDLE
  │ file selected (valid)
  ▼
FILE_READY (preview shown)
  │ Cancel
  ├──────────────────► IDLE
  │
  │ Upload File clicked
  ▼
PROCESSING
  │ API success
  ├──────────────────► RESULTS
  │ API error
  └──────────────────► ERROR
                         │ Try Again
                         └─► IDLE
RESULTS
  │ Import Another
  └──────────────────► IDLE
```

---

## 3. Error Flows

### 3.1 Invalid File Type

```
User drops non-CSV file
  → Client detects wrong type
  → Drop zone shows red border
  → Error message: "Please upload a CSV file (.csv)"
  → Upload File button stays disabled
  → User must re-select
```

### 3.2 File Too Large (Client-side)

```
User drops CSV > 10MB
  → Client detects size
  → Error: "File is too large. Maximum size is 10MB."
  → No API call made
```

### 3.3 Empty CSV

```
User uploads CSV with no data rows
  → PapaParse returns 0 rows
  → Error: "CSV file appears to be empty. Please check your file."
  → No API call made
```

### 3.4 API Error (500)

```
Backend returns 500
  → Processing animation stops
  → Error banner appears
  → Message: "Something went wrong during import. Please try again."
  → [Try Again] button → returns to IDLE
```

### 3.5 All Records Skipped

```
API returns success but imported = 0
  → Summary shows: Total: N, Imported: 0, Skipped: N
  → Empty state in Results table
  → Message: "All records were skipped. Records without an email or
    mobile number cannot be imported."
  → Skipped table shows which records were excluded
```

---

## 4. Edge Case Handling (UI)

| Edge Case | Frontend Behavior |
|---|---|
| CSV with 1 column | Show preview normally, let backend handle |
| CSV with 500+ rows | Preview shows first 20 + "500 rows total" |
| CSV with no headers | PapaParse assigns auto-names (col1, col2...), shown in preview |
| Very long values | Truncated with `...` + tooltip on hover |
| Unicode characters | Displayed correctly (UTF-8 parsing) |
| Special chars in names | Displayed correctly |
| Mixed case column names | Normalized server-side, shown raw in preview |

---

## 5. Download Sample CSV

The sample CSV download link produces a file with GrowEasy CRM column names for user guidance. Importantly, the application will also accept CSVs with completely different column names.

Sample CSV format:
```csv
created_at,name,email,country_code,mobile_without_country_code,company,city,state,country,lead_owner,crm_status,crm_note,data_source,possession_time,description
2026-05-13 14:20:48,John Doe,john.doe@example.com,+91,9876543210,GrowEasy,Mumbai,Maharashtra,India,test@gmail.com,GOOD_LEAD_FOLLOW_UP,Client is asking to reschedule demo,,,
2026-05-13 14:25:30,Sarah Johnson,sarah.johnson@example.com,+91,9876543211,Tech Solutions,Bangalore,Karnataka,India,test@gmail.com,DID_NOT_CONNECT,"Person was busy, will try again next week",,,
```

This file is served as a static asset from the Next.js public folder.
