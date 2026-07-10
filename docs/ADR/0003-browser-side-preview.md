# ADR-0003: Browser-Side CSV Preview with PapaParse

**Status:** Accepted  
**Date:** 2026-07-08

---

## Context

The application needs to show the user a preview of their CSV before committing to the AI import. A decision was needed on where this parsing happens — in the browser before the API call, or on the server after an initial upload.

## Decision

CSV parsing for preview purposes happens entirely in the browser using PapaParse. The file is never sent to the backend until the user explicitly clicks "Upload File" / "Confirm Import".

The backend only receives the file once — at the point of confirmed import — and parses it again server-side using the same PapaParse library for consistency.

## Consequences

**Benefits:**
- Preview is instantaneous — no network round-trip, no backend load
- File validation (type, size, emptiness) happens client-side before any API call
- Reduces unnecessary backend requests from users who upload and cancel
- No wasted Gemini API budget on cancelled imports
- Satisfies the assignment's explicit requirement: "No AI processing should happen during preview"

**Tradeoffs:**
- CSV is parsed twice (once in browser for preview, once on server for import)
- Minor inconsistency risk if PapaParse versions differ between environments (mitigated by pinning the same version)
- Large CSVs (close to 10MB) may cause momentary UI thread blocking — mitigated by PapaParse's streaming mode

## Alternatives Considered

| Alternative | Reason Rejected |
|---|---|
| Send file to backend for preview | Adds latency; wastes server resources; violates assignment requirement |
| Send only first N rows to backend for preview | Still a network call; adds a separate preview API endpoint |
| No preview at all | Poor UX; user cannot verify data before costly AI processing |
| Web Worker for parsing | Over-engineering for a CSV that is already client-side validated to ≤10MB |

## Implementation Notes

```typescript
// useCSVParser.ts — browser-side only
Papa.parse(file, {
  header: true,
  skipEmptyLines: true,
  complete: (result) => {
    setRows(result.data);
    setHeaders(result.meta.fields ?? []);
  },
});
```

The server-side parser uses identical configuration, ensuring what the user sees in preview matches what the AI receives.

## Revisit Trigger

If the assignment required showing AI-extracted fields in the preview (rather than raw CSV data), server-side preview would become necessary. Under the current scope, browser-side preview is strictly superior.
