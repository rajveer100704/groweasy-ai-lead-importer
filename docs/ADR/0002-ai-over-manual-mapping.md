# ADR-0002: AI Semantic Extraction over Manual Field Mapping

**Status:** Accepted  
**Date:** 2026-07-08

---

## Context

CSV exports from Facebook Lead Ads, Google Ads, real estate CRMs, and marketing agencies use wildly different column names for the same underlying data. A lead's phone number might appear as `Phone`, `Contact Number`, `Mobile`, `رقم الهاتف` (Arabic), or embedded inside a `Notes` column. A decision was needed on how to map arbitrary CSV columns to GrowEasy's fixed CRM schema.

## Decision

Use Google Gemini 1.5 Flash to semantically extract CRM fields from each CSV row, rather than requiring the user to manually map columns through a UI wizard.

The AI receives each row as a JSON object with its original column names and values, and is instructed to return a structured CRM record. No user interaction is required between upload and results.

## Consequences

**Benefits:**
- Zero friction for the user — upload and done
- Handles any column naming convention, any language, any source
- Extracts useful data from free-text fields (e.g., phone numbers buried in notes)
- Applies business rules automatically (e.g., which phone number goes first, status mapping)
- Directly satisfies the assignment's core requirement

**Tradeoffs:**
- Adds latency (~3–10 seconds for a 100-row CSV depending on batch processing)
- Adds cost (Gemini API calls per batch)
- Extraction quality depends on prompt quality — requires careful prompt engineering
- AI can make mistakes; Zod validation catches schema violations but not semantic errors

## Alternatives Considered

| Alternative | Reason Rejected |
|---|---|
| Manual mapping wizard (drag columns to fields) | Poor UX; requires user expertise; fails on non-English headers |
| Regex/heuristic matching | Brittle; fails on novel column names; impossible to maintain |
| Deterministic lookup table (column name → field) | Only works for known column names; useless for agency exports |
| Fine-tuned local model | Far beyond assignment scope; significant infrastructure overhead |

## Prompt Engineering Decisions

To maximize extraction quality:
1. `temperature: 0` — deterministic output, no creativity
2. `responseMimeType: 'application/json'` — forces JSON output
3. `_confidence` field — model self-audits, reducing hallucination rate
4. Batch size of 20 — balances accuracy, cost, and retry granularity
5. Single retry on failure — resilient without cost explosion

## Revisit Trigger

If the AI consistently misclassifies a specific type of export, the prompt should be updated with explicit examples for that format. The prompt is the primary quality lever.
