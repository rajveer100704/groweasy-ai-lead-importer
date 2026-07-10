# AI Extraction Design & Prompt Engineering

## GrowEasy AI Smart CSV Import — External Lead Import Engine

---

## 1. AI Module Philosophy

The AI module is the **heart** of this application. Everything else (CSV parsing, validation, routing) is deterministic boilerplate. The AI is what makes this project valuable.

**Core principle:** The AI's job is semantic field mapping. Given a record with arbitrary column names and values, it must understand which column maps to which CRM field — even when the columns are named completely differently.

Examples the AI must handle:
- `"Lead Name"` → `name`
- `"Contact Number"` → `mobile_without_country_code`
- `"Prospect"` → `name`
- `"Call Status"` → `crm_status`
- `"Remarks"` → `crm_note`
- `"رقم الهاتف"` → `mobile_without_country_code` (Arabic)
- `"Assigned To"` → `lead_owner`

---

## 2. Input Preparation (Pre-Prompt)

Before building the prompt, each row is converted from a raw `NormalizedRow` to a clean JSON string. This is critical — LLMs understand JSON far better than raw CSV strings.

**Raw normalized row example:**
```json
{
  "lead_name": "Rajveer Mehta",
  "phone_number": "9876543210",
  "current_city": "Delhi",
  "sales_person": "Amit Kumar",
  "lead_comments": "Interested after Diwali, has budget"
}
```

Each row is serialized and included in the batch as a numbered JSON object.

---

## 3. Complete Prompt Template

```
SYSTEM INSTRUCTIONS
───────────────────
You are an expert CRM data extraction engine for GrowEasy, an AI-powered real estate and sales CRM platform in India.

Your ONLY task is to analyze input records (which come from CSV exports of varying formats) and extract the required CRM fields.

STRICT RULES:
1. Return ONLY a valid JSON object. No markdown. No explanation. No code blocks.
2. Never hallucinate. If a value cannot be confidently extracted, return an empty string "".
3. Never modify or invent data. Extract only what exists in the input.
4. Keep all values as strings.

───────────────────
CRM FIELDS TO EXTRACT
───────────────────
For each record, extract these 15 fields:

- created_at: Lead creation date. Must be parseable by JavaScript's new Date(). Format: ISO 8601 preferred (e.g. "2026-05-13T14:20:48"). If no date exists, return "".
- name: Full name of the lead/person.
- email: Primary email address. If multiple emails, use the first one.
- country_code: Country calling code (e.g. "+91", "+1"). Include the + sign.
- mobile_without_country_code: Mobile/phone number WITHOUT country code. Digits only (e.g. "9876543210").
- company: Company or organization name.
- city: City of the lead.
- state: State or province.
- country: Country name.
- lead_owner: Sales representative email or name assigned to this lead.
- crm_status: Lead status. MUST be exactly one of the allowed values below, or "".
- crm_note: All notes, remarks, follow-up comments, extra phone numbers, extra emails, or any useful information that doesn't fit another field.
- data_source: Lead source. MUST be exactly one of the allowed values below, or "".
- possession_time: Property possession timeline (real estate context). E.g. "Ready to move", "6 months", "Q2 2027".
- description: Any additional description or context about the lead.

───────────────────
ALLOWED VALUES
───────────────────

crm_status — use ONLY one of these exact strings:
  GOOD_LEAD_FOLLOW_UP   → Lead is interested, needs follow-up
  DID_NOT_CONNECT       → Could not reach the lead
  BAD_LEAD              → Lead is not interested or invalid
  SALE_DONE             → Deal is closed

data_source — use ONLY one of these exact strings, or "" if none match:
  leads_on_demand
  meridian_tower
  eden_park
  varah_swamy
  sarjapur_plots

───────────────────
ADDITIONAL RULES
───────────────────

1. MULTIPLE CONTACTS:
   - If multiple email addresses exist in a record, put the FIRST email in "email" and append the rest to "crm_note" (prefix: "Additional emails: ").
   - If multiple phone numbers exist, put the FIRST in "mobile_without_country_code" and append the rest to "crm_note" (prefix: "Additional phones: ").

2. PHONE NORMALIZATION:
   - Strip all spaces, dashes, and parentheses from phone numbers.
   - Never include the country code in mobile_without_country_code.
   - If the phone number starts with +91, strip it.

3. DATE FORMAT:
   - created_at must be parseable by JavaScript: new Date(created_at)
   - Acceptable formats: "2026-05-13T14:20:48", "2026-05-13", "May 13, 2026", etc.
   - If date cannot be parsed, return "".

4. SKIP RULE:
   - If a record has NO email AND NO mobile number, set a special field "skip": true in the output.
   - Otherwise do NOT include "skip" or set "skip": false.

5. CRM STATUS MAPPING (use best judgment):
   - "Interested", "Hot lead", "Callback requested" → GOOD_LEAD_FOLLOW_UP
   - "Not picked", "No answer", "Busy", "Switched off" → DID_NOT_CONNECT
   - "Not interested", "Wrong number", "Duplicate", "Junk" → BAD_LEAD
   - "Booked", "Deal done", "Payment received", "Sold" → SALE_DONE
   - Ambiguous or missing → ""

6. DATA SOURCE MAPPING:
   - Only map if you are CONFIDENT the source matches one of the 5 allowed values.
   - "Facebook", "Meta", "FB" → leads_on_demand (if no other match)
   - If uncertain → ""

7. CRM NOTE AGGREGATION:
   - Combine: remarks, follow-up notes, extra contacts, property requirements, budget, timeline.
   - Separate multiple items with ". "

───────────────────
OUTPUT FORMAT
───────────────────
Return ONLY this JSON structure. Nothing else.

IMPORTANT: For each record, also include a "_confidence" field (0.0 to 1.0) that
represents your overall confidence in the extraction quality for that record.
This field is for internal reasoning only and helps you reason more carefully.
Do NOT explain it. Just include it alongside the other fields.

{
  "records": [
    {
      "created_at": "",
      "name": "",
      "email": "",
      "country_code": "",
      "mobile_without_country_code": "",
      "company": "",
      "city": "",
      "state": "",
      "country": "",
      "lead_owner": "",
      "crm_status": "",
      "crm_note": "",
      "data_source": "",
      "possession_time": "",
      "description": "",
      "skip": false,
      "_confidence": 0.95
    }
  ]
}

───────────────────
INPUT RECORDS
───────────────────
Process the following {{RECORD_COUNT}} records:

{{RECORDS_JSON}}
```

---

## 4. Prompt Construction Code

```typescript
// prompt.service.ts

const CRM_STATUS_VALUES = [
  'GOOD_LEAD_FOLLOW_UP',
  'DID_NOT_CONNECT',
  'BAD_LEAD',
  'SALE_DONE',
] as const;

const DATA_SOURCE_VALUES = [
  'leads_on_demand',
  'meridian_tower',
  'eden_park',
  'varah_swamy',
  'sarjapur_plots',
] as const;

export function buildExtractionPrompt(records: NormalizedRow[]): string {
  const recordsJson = records
    .map((record, i) => `Record ${i + 1}:\n${JSON.stringify(record, null, 2)}`)
    .join('\n\n');

  return PROMPT_TEMPLATE
    .replace('{{RECORD_COUNT}}', String(records.length))
    .replace('{{RECORDS_JSON}}', recordsJson);
}
```

---

## 5. Gemini Configuration

```typescript
// gemini.service.ts

const model = genAI.getGenerativeModel({
  model: 'gemini-1.5-flash',
  generationConfig: {
    temperature: 0,          // Deterministic — no creativity needed
    topP: 1,
    topK: 1,
    responseMimeType: 'application/json',  // Force JSON output
  },
});
```

**Why temperature = 0?**
- We need deterministic extraction, not creative writing.
- Higher temperature increases hallucination risk.

**Why gemini-1.5-flash?**
- Fast response time (important for batch processing)
- Very cost-effective (critical for intern-level budget)
- Sufficient context window for 20-record batches
- Strong instruction-following capability

---

## 6. JSON Parsing Strategy

```typescript
// extraction.service.ts

function parseAIResponse(rawText: string): unknown {
  // Strategy 1: Direct JSON parse
  try {
    return JSON.parse(rawText);
  } catch {
    // Strategy 2: Extract JSON from markdown code blocks
    const jsonMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch?.[1]) {
      try {
        return JSON.parse(jsonMatch[1]);
      } catch {
        // continue
      }
    }
    // Strategy 3: Find first { ... } block
    const objectMatch = rawText.match(/\{[\s\S]*\}/);
    if (objectMatch?.[0]) {
      try {
        return JSON.parse(objectMatch[0]);
      } catch {
        // continue
      }
    }
    throw new Error('Could not parse AI response as JSON');
  }
}
```

---

## 7. Zod Validation Schema

```typescript
// crm.validator.ts

const AIRecordSchema = z.object({
  created_at: z.string().default(''),
  name: z.string().default(''),
  email: z.string().default(''),
  country_code: z.string().default(''),
  mobile_without_country_code: z.string().default(''),
  company: z.string().default(''),
  city: z.string().default(''),
  state: z.string().default(''),
  country: z.string().default(''),
  lead_owner: z.string().default(''),
  crm_status: z
    .enum(['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'])
    .or(z.literal(''))
    .default(''),
  crm_note: z.string().default(''),
  data_source: z
    .enum(['leads_on_demand', 'meridian_tower', 'eden_park', 'varah_swamy', 'sarjapur_plots'])
    .or(z.literal(''))
    .default(''),
  possession_time: z.string().default(''),
  description: z.string().default(''),
  skip: z.boolean().optional().default(false),
  _confidence: z.number().optional(), // AI internal reasoning field — stripped before returning
});

const AIResponseSchema = z.object({
  records: z.array(AIRecordSchema),
});

export function validateAIResponse(raw: unknown): AIRecord[] {
  const parsed = AIResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`AI response validation failed: ${parsed.error.message}`);
  }
  return parsed.data.records;
}
```

---

## 7.1 Confidence Score Technique

The prompt instructs Gemini to include a `_confidence` field (0.0–1.0) in each extracted record.

**Why this works:**

1. **The model reasons better.** When forced to score its own confidence, the model is more careful and deliberate about extraction decisions. It self-audits during generation.

2. **Fewer hallucinations.** The confidence requirement acts as an internal signal: "Should I guess here or return empty string?" Lower confidence typically causes the model to return `""` rather than invent a value.

3. **Zero cost to the frontend.** The `_confidence` field is silently stripped in the CRM Normalizer before the record enters the response:

```typescript
// mappers/crm.mapper.ts

function stripInternalFields(record: AIRecord): CRMRecord {
  const { _confidence, skip, ...crmFields } = record;
  // _confidence used only for potential future logging
  // skip handled by the skip rule logic above
  return crmFields as CRMRecord;
}
```

4. **Future-proof.** If we later want to log low-confidence records separately (e.g., send to a review queue), the data is already in the AI response — we just need to stop discarding it.

**The frontend never sees `_confidence`.** It is purely a backend inference quality technique.

---

## 8. Retry Strategy

```typescript
// extraction.service.ts

async function extractBatch(
  batch: NormalizedRow[],
  batchIndex: number,
): Promise<CRMRecord[]> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const prompt = buildExtractionPrompt(batch);
      const rawText = await geminiService.generateContent(prompt);
      const parsed = parseAIResponse(rawText);
      const validated = validateAIResponse(parsed);
      return mapAIRecordsToCRM(validated, batch);
    } catch (err) {
      logger.warn({ batchIndex, attempt, err }, 'AI batch attempt failed');
      if (attempt === 2) {
        logger.error({ batchIndex }, 'AI batch failed after retry — skipping');
        return [];
      }
    }
  }
  return []; // unreachable, satisfies TypeScript
}
```

---

## 9. Handling Messy Datasets

The AI should gracefully handle these real-world scenarios:

| Scenario | Example Input | Expected Handling |
|---|---|---|
| Inconsistent phone format | `"+91 98765 43210"` | Strip to `"9876543210"` |
| Multiple phones in one cell | `"9876543210 / 9123456789"` | First in mobile, second in note |
| Status in plain English | `"Follow up tomorrow"` | Map to `GOOD_LEAD_FOLLOW_UP` |
| Date in different format | `"13-May-2026"` | Convert to parseable format |
| Name in all caps | `"JOHN DOE"` | Return as-is (no normalization) |
| Merged name+company | `"Rajesh (ABC Corp)"` | Extract name from parenthetical |
| Notes in Hindi | `"कल कॉल करना है"` | Preserve in crm_note |
| Empty row between records | All values empty | Already filtered by normalizer |
| Duplicate headers | `email, email` | PapaParse handles (renames) |
| BOM character at start | `\uFEFF` prefix | PapaParse handles automatically |

---

## 10. Why Not Deterministic Field Mapping?

Traditional CRM importers use explicit field mapping:
```
"Lead Name" → name ✓
"Phone" → mobile ✓
"Unknown Field" → ??? (user must map manually)
```

This fails when:
- Column names are in another language
- Column names are abbreviations
- Multiple columns contain phone-like data
- Comments contain embedded contact info

The AI approach:
- Understands semantics, not just labels
- Handles multiple languages
- Extracts from free-text fields
- Combines info from multiple columns into one CRM field
- Applies business rules (which number goes first, etc.)

**This is the engineering innovation the assignment is testing.**
