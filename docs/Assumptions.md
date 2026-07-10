# Assumptions

## GrowEasy AI Smart CSV Import — External Lead Import Engine

These assumptions were made during design and must hold for the system to behave as documented. If any assumption is violated, the corresponding component may need revisiting.

---

## 1. Input Data

| Assumption | Implication if violated |
|---|---|
| CSV files are UTF-8 encoded (with or without BOM) | Non-UTF-8 files (e.g. Windows-1252) may produce garbled output; PapaParse handles BOM automatically |
| CSV files have a header row as the first row | Headerless CSVs will have auto-generated column names (col1, col2...) which reduces AI extraction accuracy |
| Each CSV row represents exactly one lead | Multi-row leads (e.g. one lead split across multiple rows) will be treated as separate records |
| CSV values are plain text strings | Binary data, formulae, or embedded HTML in cells may confuse the AI |
| Maximum CSV size is 10MB | Larger files are rejected at the Multer middleware layer |
| Maximum 1,000 rows per CSV | Rows beyond 1,000 are truncated; a warning is logged |

---

## 2. AI / Gemini

| Assumption | Implication if violated |
|---|---|
| Gemini 1.5 Flash API is available and the API key is valid | All imports will fail with a 500 error |
| Gemini returns JSON when `responseMimeType: 'application/json'` is set | JSON parsing fallback strategies handle cases where it returns markdown-wrapped JSON |
| Gemini API quota is sufficient for the expected import volume | Rate limit errors (429) from Gemini cascade to a 500 response with retry suggestion |
| AI extraction accuracy is acceptable for the 15 CRM fields defined | Unknown column formats may reduce accuracy; prompt updates are the primary quality lever |
| Gemini response time is under 30 seconds per batch of 20 records | Slower responses may cause the Express request to time out at 120 seconds for large CSVs |

---

## 3. Infrastructure

| Assumption | Implication if violated |
|---|---|
| The application handles one request at a time per IP (rate limited to 10/15min) | Concurrent requests from multiple users will each be processed independently and correctly |
| The backend is stateless — no shared memory or disk writes between requests | Any attempt to add in-process caching would break under Render's multi-instance deployment |
| Render free tier provides sufficient compute for batch AI processing | Cold starts on Render free tier add 15–30 seconds to the first request after inactivity |
| Vercel and Render stay within free tier limits during evaluation | No action needed for an assignment; monitor if usage grows |

---

## 4. Data & Privacy

| Assumption | Implication if violated |
|---|---|
| No lead data is persisted anywhere | If a database is added later, GDPR/DPDP consent handling must be designed |
| Lead data sent to Gemini is subject to Google's data processing terms | Clients with strict data residency requirements would need a private LLM deployment |
| The application is single-tenant (one user at a time during evaluation) | Multi-tenancy would require authentication, RBAC, and per-user import isolation |
| The API is publicly accessible (no authentication) | In production, this endpoint must be behind auth |

---

## 5. Project Scope

| Assumption | Implication if violated |
|---|---|
| CRM status values are fixed: 4 options as defined | Additional statuses require prompt update + Zod schema update |
| Data source values are fixed: 5 options as defined | Additional sources require prompt update + Zod schema update |
| GrowEasy's internal CRM accepts records in the 15-field schema documented here | If the schema differs, the field mapping in the AI prompt must be updated |
| The assignment evaluator will test with CSV files in common formats (Facebook Lead Ads, Google Ads, manual Excel exports) | Edge cases like RTL scripts or non-standard delimiters may need specific test cases |
