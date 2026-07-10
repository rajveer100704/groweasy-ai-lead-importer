# Error Handling Strategy

## GrowEasy AI Lead Importer

---

## 1. Error Taxonomy

| Category | Examples | Handling |
|---|---|---|
| **Client errors** | No file, wrong type, file too large | 400/413 with clear message |
| **Validation errors** | Empty CSV, no valid rows | 400 with descriptive message |
| **AI errors** | Malformed JSON, schema mismatch | Retry once → skip batch |
| **External API errors** | Gemini quota exceeded, network | 500 with retry suggestion |
| **Rate limit errors** | Too many requests from same IP | 429 with Retry-After header |
| **Unexpected errors** | Unhandled exceptions | 500 with generic message, logged |

---

## 2. Error Class

```typescript
// types/index.ts

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode: string,
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }
}
```

---

## 3. Error Flow

```
Request arrives
     │
     ▼
Multer middleware
     │
     ├─► MulterError (file too large) → 413
     ├─► AppError (wrong file type)  → 400
     │
     ▼
Controller
     │
     ├─► try { ... service calls ... }
     │
     ├─► AppError thrown → propagates to error middleware
     │
     ├─► Unexpected error → error middleware logs + 500
     │
     ▼
Error Middleware
     │
     ├─► AppError → { success: false, error: { code, message } }
     ├─► MulterError → mapped to AppError response
     └─► Unknown → 500 generic
```

---

## 4. AI Error Handling (Partial Success)

The AI error strategy is the most nuanced part. Unlike HTTP errors, AI errors should not fail the entire request.

```
Batch 1 (records 1-20)
    → Success → 20 records added

Batch 2 (records 21-40)
    → AI returns invalid JSON → retry
    → Retry fails → skip batch 2, log error
    → 0 records from batch 2

Batch 3 (records 41-60)
    → Success → 20 records added

Final result:
    total: 60
    imported: 40
    skipped: 20 (due to AI batch failure)
```

This means a CSV of 1000 rows will always return something, even if some batches fail.

---

## 5. Frontend Error Handling

### API Error Display

```typescript
// hooks/useImport.ts

const mutation = useMutation({
  mutationFn: importCSV,
  onError: (error: AxiosError<ApiErrorResponse>) => {
    const code = error.response?.data?.error?.code ?? 'UNKNOWN';
    const message = error.response?.data?.error?.message ?? 'Something went wrong';
    toast.error(message); // shadcn/ui toast
  },
});
```

### Error Message Mapping (Frontend)

| Error Code | User-Facing Message |
|---|---|
| `NO_FILE` | "Please select a CSV file before importing." |
| `INVALID_FILE_TYPE` | "Only CSV files are supported." |
| `EMPTY_CSV` | "Your CSV file appears to be empty." |
| `FILE_TOO_LARGE` | "File is too large. Maximum size is 10MB." |
| `RATE_LIMIT_EXCEEDED` | "Too many imports. Please wait a moment." |
| `AI_EXTRACTION_FAILED` | "AI processing failed. Please try again." |
| `INTERNAL_ERROR` | "Something went wrong. Please try again." |
| Unknown | "An unexpected error occurred. Please try again." |

---

## 6. Validation Error Messages

### Client-Side (PapaParse / before API)

| Scenario | Message |
|---|---|
| File is not `.csv` | "Please upload a CSV file (.csv format)" |
| File > 10MB | "File too large. Maximum size is 10MB" |
| CSV is empty | "CSV file contains no data rows" |
| CSV has only headers | "CSV file contains no data rows" |

### Server-Side (after API receives file)

| Scenario | Error Code | HTTP |
|---|---|---|
| No file in request | `NO_FILE` | 400 |
| Not a CSV | `INVALID_FILE_TYPE` | 400 |
| File > 10MB | `FILE_TOO_LARGE` | 413 |
| 0 rows after parsing | `EMPTY_CSV` | 400 |

---

## 7. Logging Levels

```
DEBUG  → Only in development, verbose row-level info
INFO   → Normal operation milestones
WARN   → Recoverable issues (AI batch retry, skipped row)
ERROR  → Non-recoverable issues (AI batch failed, unhandled exception)
```

Production logging should be INFO and above.

---

## 8. Structured Log Examples

```json
// Import started
{ "level": "info", "event": "import_started", "fileSize": 45632, "time": "..." }

// Batch started
{ "level": "info", "event": "batch_started", "batchIndex": 1, "batchSize": 20, "time": "..." }

// Batch succeeded
{ "level": "info", "event": "batch_completed", "batchIndex": 1, "extracted": 18, "time": "..." }

// Batch failed, retrying
{ "level": "warn", "event": "batch_retry", "batchIndex": 2, "attempt": 1, "error": "Invalid JSON", "time": "..." }

// Batch skipped after retry
{ "level": "error", "event": "batch_skipped", "batchIndex": 2, "error": "Retry failed", "time": "..." }

// Record skipped (no contact)
{ "level": "warn", "event": "record_skipped", "reason": "No email or mobile", "time": "..." }

// Import completed
{ "level": "info", "event": "import_completed", "total": 60, "imported": 40, "skipped": 20, "durationMs": 8420, "time": "..." }

// Unhandled error
{ "level": "error", "event": "unhandled_error", "error": "...", "stack": "...", "time": "..." }
```

---

## 9. Never Do This

```typescript
// ❌ Never swallow errors silently
try {
  await extractBatch(batch);
} catch {
  // do nothing
}

// ❌ Never use console.log
console.log('Batch processed');

// ❌ Never expose internal error details to client
res.status(500).json({ error: err.stack });

// ❌ Never let AI failure block entire response
if (aiBatchFails) throw new Error('Import failed');

// ✅ Instead: skip failed batch, log it, continue
if (aiBatchFails) {
  logger.error({ batchIndex, error }, 'Skipping failed batch');
  continue;
}
```
