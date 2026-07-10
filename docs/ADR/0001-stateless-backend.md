# ADR-0001: Stateless Backend with No Persistence

**Status:** Accepted  
**Date:** 2026-07-08

---

## Context

The application receives a CSV file, processes it through an AI pipeline, and returns CRM records. A decision was needed on whether to persist import results in a database between requests.

## Decision

The backend is fully stateless. No database. No session storage. No cache. Each `POST /api/import` request is a self-contained unit — it receives a file, processes it, and returns results. Nothing is written to disk or stored beyond the lifetime of the request.

## Consequences

**Benefits:**
- Zero infrastructure cost (no database service needed)
- Simpler deployment — single Node.js process on Render free tier
- No data migration, schema management, or connection pooling required
- No GDPR/data retention concerns for lead data
- Easier to reason about: input → output, no side effects

**Tradeoffs:**
- Import results cannot be retrieved after the browser tab is closed
- No audit trail of past imports
- No ability to resume a failed import

## Alternatives Considered

| Alternative | Reason Rejected |
|---|---|
| PostgreSQL on Supabase | Adds schema design, ORM, and connection management — none required by the assignment |
| SQLite (file-based) | Mutable state on Render free tier is wiped on redeploy |
| Redis (results cache) | Adds infrastructure dependency; TTL management adds complexity |

## Revisit Trigger

If GrowEasy integrates this feature into a production CRM, persistence would be the first addition — storing each import as a job record with status, summary, and record IDs linked to a leads table.
