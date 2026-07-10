# Project Goal

## What Are We Building?

**GrowEasy AI Lead Importer** — an AI-powered CSV ingestion engine that allows GrowEasy users to upload CSV files from any source (Facebook Ads, Google Ads, Excel, real estate CRMs, sales reports, marketing agencies, manually created spreadsheets) and automatically extract, normalize, and display structured CRM lead records — without any manual field mapping.

---

## Problem Statement

GrowEasy's CRM platform captures leads from ad campaigns in real time. However, businesses also receive leads from other sources — offline exports, partner agencies, third-party platforms — all using different column names and structures.

Today, there is no clean way to import these leads into GrowEasy's CRM.

The traditional solution — a manual "field mapping" step where users drag columns to match fields — is slow, error-prone, and bad UX.

This assignment replaces the mapping wizard with **AI**.

---

## Core Innovation

> The AI replaces the manual mapping step entirely.

The system must:
- Accept **any valid CSV** regardless of column names, order, or structure
- Use an LLM (Gemini) to **semantically understand** each row
- Extract the required **GrowEasy CRM fields** intelligently
- Return a clean, structured JSON payload of CRM records

---

## What This Is NOT

This is **not** a:
- Full CRM application
- Analytics dashboard
- Authentication system
- Campaign management tool
- Generic CSV converter

This is a **focused AI ingestion pipeline** with a polished UI for the upload → preview → extract → display workflow.

---

## Success Criteria

| Criterion | Definition |
|---|---|
| Any CSV accepted | Upload works regardless of column names |
| AI extracts correctly | CRM fields populated accurately from arbitrary columns |
| Preview before processing | User sees raw data before any AI call |
| Clean results display | Imported and skipped records shown clearly |
| Production code quality | Senior-engineer-level architecture, types, logging |
| Assignment satisfied | Every functional requirement from the brief covered |

---

## Assignment Submission Target

- **Role:** Software Developer Intern
- **Company:** GrowEasy (groweasy.ai)
- **Deadline:** 12 July 2026
- **Submit to:** varun@groweasy.ai
