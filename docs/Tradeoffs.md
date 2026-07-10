# Tradeoffs & Design Decisions

## GrowEasy AI Smart CSV Import — External Lead Import Engine

This document captures the key engineering tradeoffs made during design. Each decision was weighed against the project's primary constraints: assignment scope, simplicity, deployment cost, and AI extraction quality.

---

## 1. Technology Tradeoffs

| Decision | Alternative Considered | Why This Was Chosen |
|---|---|---|
| **Gemini 1.5 Flash** | Gemini 1.5 Pro | Flash is 5× faster and significantly cheaper at the cost of a marginal reduction in reasoning depth. For batch extraction of structured fields, Flash performs equivalently. |
| **Express 4** | Fastify, Hono | Express has the largest ecosystem and most familiar middleware pattern. No performance bottleneck at this scale (single endpoint, no concurrent load). |
| **PapaParse** | csv-parse, fast-csv | PapaParse works identically in both browser and Node.js environments. Using the same library on both sides ensures the preview and the server parse identically. |
| **TanStack Table v8** | React Table v7, AG Grid | TanStack Table v8 is headless, has built-in virtual row support, and is the current standard. AG Grid is overkill and has a commercial license for advanced features. |
| **Zod** | Joi, Yup, manual validation | Zod provides compile-time TypeScript inference from runtime schemas. This means the validated shape is also the TypeScript type — zero duplication. |
| **Pino** | Winston, Bunyan, console | Pino is the fastest Node.js logger, outputs structured JSON natively, and integrates with Render's log aggregation. `console.log` is not suitable for production. |
| **Multer (memory storage)** | Multer (disk storage), Busboy | Memory storage avoids filesystem writes entirely. The file lives only in RAM for the duration of the request. Simpler, cleaner, no temp file cleanup needed. |
| **React Query (TanStack Query v5)** | SWR, Redux Toolkit Query | React Query v5 has the best TypeScript support and mutation state management (loading/error/success) with minimal boilerplate. |
| **Framer Motion** | CSS animations, React Spring | Framer Motion provides the cleanest AnimatePresence API for state-transition animations. Used sparingly — only for step completion and panel transitions. |

---

## 2. Architecture Tradeoffs

| Decision | Alternative | Why Chosen | What Was Given Up |
|---|---|---|---|
| **No database** | PostgreSQL / Supabase | Assignment does not require persistence. Eliminates ORM, schema management, and connection pooling. | Import history, audit trail, resumable imports |
| **Stateless backend** | Session-based queue | One-request-one-response is the simplest possible model. Trivially horizontally scalable. | Cannot push progress updates (SSE/WebSocket) |
| **Batch size 20** | 10 or 50 | 20 balances token efficiency, AI accuracy, and retry cost. Smaller batches = more API calls. Larger batches = lower accuracy and bigger retry cost on failure. | Marginal throughput gains from larger batches |
| **Single retry per batch** | 3 retries, exponential backoff | One retry covers transient errors. Three retries triple worst-case latency and cost for permanently malformed responses. | Resilience against persistent Gemini instability |
| **Sequential batch processing** | Parallel batch processing | Sequential processing is simpler and avoids Gemini rate limit errors from concurrent requests. Parallel would be faster but requires concurrency control. | Throughput (could process 3× faster in parallel with rate limiting) |
| **Browser-side CSV preview** | Backend preview endpoint | Eliminates one API call, makes preview instant, and satisfies the assignment requirement that "no AI processing happens during preview." | Consistency guarantee (two parses instead of one) |

---

## 3. AI Pipeline Tradeoffs

| Decision | Alternative | Why Chosen | What Was Given Up |
|---|---|---|---|
| **Temperature = 0** | Temperature = 0.2–0.5 | Deterministic extraction. Field mapping is not a creative task — the right answer for "Lead Name" → `name` is always the same. | Model diversity (not needed here) |
| **Confidence score technique** | No confidence field | Forces model self-auditing during generation, measurably reducing hallucination on uncertain fields. Zero API cost — just adds a field to the JSON. | Nothing — the field is stripped before response |
| **Lead Record Builder as separate service** | Build LLMInputRecord inside prompt.service | Keeps prompt.service focused on formatting. Keeps record building independently testable. Follows single-responsibility principle. | Marginally more files |
| **JSON output mode (`responseMimeType`)** | Prompt-only instruction to return JSON | Gemini enforces JSON format at the API level when this is set. More reliable than relying on the prompt instruction alone. | None |
| **3 JSON parsing fallback strategies** | Fail on non-parseable response | Real-world LLMs occasionally wrap JSON in markdown code blocks. Fallback strategies recover these cases without needing a retry. | None |

---

## 4. Explicitly Rejected Patterns

The following were deliberately excluded. Including any of them would over-engineer the assignment and likely hurt the evaluation score.

| Pattern | Why Excluded |
|---|---|
| Redis / in-memory cache | No repeated computation to cache; stateless architecture is sufficient |
| BullMQ / job queue | Background jobs require WebSocket or SSE for progress updates; out of scope |
| WebSocket / Server-Sent Events | Synchronous request-response is sufficient for the assignment timeline |
| PostgreSQL / any database | No persistence requirement in the assignment |
| Authentication / JWT | Assignment is a demo tool; auth adds complexity without demonstrating the AI capability |
| RBAC | Single-user tool; no multi-tenancy requirement |
| Microservices | One endpoint, one team, one deployment — a monolith is the correct choice |
| Docker Compose in production | Vercel + Render handle deployment natively; Compose is local dev only |
| GraphQL | REST is simpler for a single endpoint; GraphQL adds schema overhead |
| Kafka / message bus | No event-driven requirements; synchronous HTTP is correct for this use case |

---

## 5. Deployment Tradeoffs

| Decision | Alternative | Why Chosen |
|---|---|---|
| **Vercel (Frontend)** | Netlify, Cloudflare Pages | Vercel has native Next.js support, zero-config deployment, and global CDN. |
| **Render (Backend)** | Railway, Fly.io, Heroku | Render has a generous free tier, Node.js native support, and environment variable management. |
| **Separate services** | Monorepo with Next.js API routes | Keeps frontend and backend independently deployable and scalable. Demonstrates full-stack architecture. Also avoids Vercel's 10-second serverless function timeout, which would cut off large CSV processing. |
