# Frontend Design Specification

## GrowEasy AI Smart CSV Import — External Lead Import Engine

---

## 1. Design Language

GrowEasy's brand uses:
- **Primary Color:** `#294744` (deep teal-green)
- **Accent Color:** `#3eb489` (mint green for CTAs)
- **Background:** `#ffffff` / `#f9fafb`
- **Surface:** `#f4f6f5`
- **Text Primary:** `#111827`
- **Text Secondary:** `#6b7280`
- **Font:** Inter (matches GrowEasy's own Inter usage from source code)
- **Border Radius:** 8px (cards), 6px (buttons)
- **Shadow:** Soft, low-opacity — `0 1px 3px rgba(0,0,0,0.08)`

The UI must feel like a native feature of GrowEasy — not an external tool. Clean, minimal, professional, data-forward.

---

## 2. State Machine (Finite State Machine)

The application is a **single-page workflow** driven by an explicit FSM. There is no routing. All state transitions are managed exclusively inside `ImportWorkflow.tsx`.

**Why a strict FSM?** Eliminates dozens of React bugs: no half-loaded states, no mismatched button visibility, no concurrent API calls, no stale previews after errors.

```typescript
// components/ImportWorkflow.tsx

type WorkflowState =
  | 'IDLE'           // Drop zone shown, no file selected
  | 'FILE_SELECTED'  // File is parsed by PapaParse — pending preview confirmation
  | 'PREVIEW'        // Raw CSV rows displayed in table — no API call yet
  | 'IMPORTING'      // POST /api/import in flight — loading animation shown
  | 'RESULTS'        // Import complete — CRM records table shown
  | 'ERROR'          // API call failed — error banner shown
  | 'RESET';         // Alias for IDLE — triggered by "Import Another File"
```

**Transition table:**

| From | Event | To |
|---|---|---|
| `IDLE` | valid file dropped or selected | `FILE_SELECTED` → `PREVIEW` |
| `IDLE` | invalid file (wrong type / too large) | `IDLE` (error toast only) |
| `PREVIEW` | Cancel button clicked | `IDLE` |
| `PREVIEW` | "Upload File" button clicked | `IMPORTING` |
| `IMPORTING` | API returns success | `RESULTS` |
| `IMPORTING` | API returns error | `ERROR` |
| `ERROR` | Try Again clicked | `IDLE` |
| `RESULTS` | "Import Another File" clicked | `RESET` → `IDLE` |

**Render rule:** Each state renders exactly one top-level component. No conditional rendering based on multiple boolean flags.

```typescript
const COMPONENT_FOR_STATE: Record<WorkflowState, React.ReactNode> = {
  IDLE:          <UploadCard />,
  FILE_SELECTED: null, // transition is immediate, no UI needed
  PREVIEW:       <PreviewSection />,
  IMPORTING:     <ImportProgress />,
  RESULTS:       <ResultsSection />,
  ERROR:         <ErrorBanner />,
  RESET:         null, // transition is immediate back to IDLE
};
```

---

## 3. Component Tree

```
app/
└── page.tsx
    └── ImportWorkflow
        ├── UploadCard          (State: IDLE / DRAG_ACTIVE / FILE_SELECTED)
        │   ├── DropZone
        │   ├── FileInfo
        │   └── SampleCSVLink
        │
        ├── PreviewSection      (State: PREVIEW)
        │   ├── FileHeader
        │   │   ├── FileName
        │   │   └── RowCount
        │   ├── PreviewTable    (TanStack Table)
        │   │   ├── StickyHeader
        │   │   └── TableBody (virtualized if >100 rows)
        │   └── PreviewActions
        │       ├── CancelButton
        │       └── UploadFileButton
        │
        ├── ProcessingSection   (State: PROCESSING)
        │   ├── ProgressRing
        │   └── StepList
        │       ├── Step: Parsing CSV
        │       ├── Step: Preparing Records
        │       ├── Step: Extracting CRM Fields
        │       └── Step: Finalizing Import
        │
        └── ResultsSection      (State: RESULTS)
            ├── ImportSummary
            │   ├── TotalCard
            │   ├── ImportedCard
            │   └── SkippedCard
            ├── ResultTable     (TanStack Table)
            │   ├── StickyHeader
            │   └── TableBody
            ├── SkippedTable    (collapsed, expandable)
            └── ImportAnotherButton
```

---

## 4. Component Specifications

### 4.1 UploadCard

```
┌─────────────────────────────────────────┐
│  Import Leads via CSV                   │
│                                         │
│  ┌─────────────────────────────────┐    │
│  │                                 │    │
│  │         ⬆ Upload Icon           │    │
│  │                                 │    │
│  │   Drag & drop your CSV file     │    │
│  │   or  [Browse file]             │    │
│  │                                 │    │
│  │   Supported format: .csv        │    │
│  └─────────────────────────────────┘    │
│                                         │
│  📥 Download Sample CSV                 │
│                                         │
│  [Cancel]           [Upload File]       │
└─────────────────────────────────────────┘
```

**States:**
- `idle`: Default with dashed border
- `drag-active`: Border turns primary green, background tints
- `file-selected`: File name + size shown, Upload File becomes active
- `error`: Red border + error message (wrong type, empty file)

**Behavior:**
- Accept: `.csv` only
- Max size: 10 MB (client-side check)
- On file select: trigger PapaParse immediately
- PapaParse result passed to parent state

---

### 4.2 PreviewTable

```
┌────────────────────────────────────────────────────────────┐
│  leads_export.csv  •  127 rows                             │
├──────────┬─────────────────┬──────────────┬────────────────│
│ Name     │ Email           │ Phone        │ Source       ▸ │  ← sticky header
├──────────┼─────────────────┼──────────────┼────────────────┤
│ John Doe │ john@example.com│ 9876543210   │ Facebook     │ │
│ Sarah J  │ sarah@test.com  │ 9876543211   │ Google Ads   │ │
│ ...      │ ...             │ ...          │ ...          │ │
└──────────┴─────────────────┴──────────────┴──────────────┘
                                                 horizontal →
```

**Behavior:**
- Sticky first column + header row
- Horizontal scroll when columns overflow
- Vertical scroll (max-height: 400px)
- Show first 20 rows only in preview
- If >20 rows, show "+ N more rows" indicator
- Column widths auto-calculated from content

---

### 4.3 Processing Section

```
┌─────────────────────────────────────┐
│                                     │
│         ◌  Importing Leads...       │
│                                     │
│   ✓  Parsing CSV                    │
│   ✓  Preparing Records              │
│   ●  Extracting CRM Fields  (anim)  │
│   ○  Finalizing Import              │
│                                     │
│   This may take a few seconds...    │
│                                     │
└─────────────────────────────────────┘
```

**Behavior:**
- Steps animate in sequence (not real progress, staged UX)
- Each step takes ~2s to "complete" visually
- Actual API resolves independently
- No cancel option (don't allow mid-import cancel)

---

### 4.4 ImportSummary

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   127       │  │   121       │  │     6       │
│   Total     │  │  Imported   │  │  Skipped    │
│   Records   │  │ ✓ Success   │  │ ⚠ Skipped  │
└─────────────┘  └─────────────┘  └─────────────┘
```

Cards use color coding:
- Total: neutral gray
- Imported: primary green
- Skipped: amber

---

### 4.5 ResultTable

Columns (in order):
1. Name
2. Email
3. Country Code + Mobile
4. Company
5. City, State
6. Lead Owner
7. Status (badge)
8. Note (truncated)
9. Source (badge)

**Behavior:**
- All columns visible, horizontal scroll
- Status shown as colored badge
- Long text truncated with tooltip on hover
- Basic search bar filters across all fields

---

## 5. Page Layout

```
┌────────────────────────────────────────────┐
│  GrowEasy  •  AI Lead Importer             │  ← Minimal header
├────────────────────────────────────────────┤
│                                            │
│            [ACTIVE SECTION]                │  ← Upload / Preview / Results
│                                            │
└────────────────────────────────────────────┘
```

- Max content width: `768px` (centered)
- Page background: `#f9fafb`
- Card background: `#ffffff`
- Padding: `24px` desktop, `16px` mobile

---

## 6. Responsive Breakpoints

| Breakpoint | Behavior |
|---|---|
| < 640px | Stack all columns, single-col summary cards |
| 640px – 1024px | 2-col layout where applicable |
| > 1024px | Full layout, wide tables |

Table horizontal scroll enabled on all breakpoints.

---

## 7. Loading & Error States

| State | UI |
|---|---|
| File uploading to backend | Progress spinner in button |
| AI processing | Staged step list animation |
| API error | Red alert banner with message |
| Empty results | Illustrated empty state |
| All records skipped | Warning state with explanation |

---

## 8. Stitch Prompts

The following prompts generate the initial UI components via Stitch. After generation, adapt each output to: add TypeScript prop types, remove hardcoded data, connect to hooks, add `data-testid` attributes, and ensure accessibility.

> **Context to inject before every Stitch prompt:** GrowEasy is an AI-powered lead generation CRM platform used in India's real estate sector. Brand color: `#294744` (deep teal-green). Accent: `#3eb489` (mint green). Font: Inter. Background: `#f9fafb`. Cards: white with soft shadow and 8px radius. Tables: clean, data-forward, no decorative elements.

### Prompt 1: Upload Modal

```
Design an "Import External Leads" modal for GrowEasy AI CRM.

Visual context: Match the GrowEasy Lead Sources page aesthetic exactly.
Preserve: Inter font, #294744 teal primary, #3eb489 mint green for CTAs,
8px card radius, muted #f9fafb background, soft card shadows.
This is a data tool, not a marketing page. No decorative gradients.

Modal content:
- Title: "Import External Leads" (not "CSV Import")
- Subtitle: "Upload a CSV from Facebook Ads, Google Ads, agency exports, or any source"
- Large dashed border drop zone with upload icon
- Drop zone text: "Drag & drop your CSV file here"
- Below: "or" separator and "Browse File" link
- Below: "Supported format: .csv • Max size: 10MB"
- Below: Small link "Download Sample CSV"
- Footer: Cancel (ghost button) | Import Leads (primary #3eb489 button)

Generate: TypeScript + Tailwind CSS + shadcn/ui. No backend logic.
Reusable presentation components only. Responsive. No mock data.
```

### Prompt 2: Preview Table

```
Design a CSV preview section for GrowEasy AI CRM.

Visual context: Match GrowEasy's table styling — clean rows, subtle dividers,
sticky header, Inter font, #294744 header text, muted secondary text.

Content:
- Header row: "leads_facebook_export.csv" (filename, bold) + "• 127 rows" (muted)
- Below: Full-width responsive table with sticky header, horizontal scroll,
  vertical scroll capped at 400px
- Example columns: Lead Name, Phone, Email, Source, City, Status
- 3 sample rows of realistic data
- Below table: "Showing first 20 rows of 127" (muted, small)
- Footer: Cancel (ghost) | Import Leads (primary #3eb489)

Generate: TypeScript + Tailwind CSS + TanStack Table v8 + shadcn/ui.
No mock data hardcoded. Props: headers[], rows[].
```

### Prompt 3: Processing State

```
Design an import processing screen for GrowEasy AI CRM.

Visual context: Centered card. Clean. Professional. Minimal animation.
Match GrowEasy spacing: 24px padding, Inter font, #294744 primary text.

Content:
- Centered animated ring/spinner (teal #3eb489)
- Title: "Extracting CRM Fields..."
- Subtitle: "AI is analyzing your leads. This may take a few seconds."
- Vertical step list (4 steps):
  1. ✓ Parsing CSV (completed — green checkmark)
  2. ✓ Preparing Records (completed — green checkmark)
  3. ● Extracting CRM Fields (active — pulsing)
  4. ○ Finalizing Import (pending — gray)

Step transitions animate via Framer Motion (scale + opacity, 200ms).
No skeleton loaders. No fake progress bar.
Generate: TypeScript + Tailwind CSS + Framer Motion + shadcn/ui.
```

### Prompt 4: Results Section

```
Design an import results section for GrowEasy AI CRM.

Visual context: Matches GrowEasy's CRM lead list view.
Clean rows, sticky header, badge-based status column, Inter font.

Top: 3 summary metric cards in a row:
  • "127" — Total Records (neutral)
  • "121" — Imported (green #16a34a background tint)
  • "6" — Skipped (amber #d97706 background tint)

Below: Full-width CRM records table (TanStack Table). Sticky header. Horizontal scroll.
Columns: Name | Email | Mobile | Company | City | Status (badge) | Source (badge) | Note

Status badge colors:
  GOOD_LEAD_FOLLOW_UP → green pill
  DID_NOT_CONNECT → gray pill
  BAD_LEAD → red pill
  SALE_DONE → blue pill

Below table: Collapsed "Skipped Records" section (expandable via chevron)
Bottom: "Import Another File" button (ghost, left-aligned)

Generate: TypeScript + Tailwind CSS + TanStack Table v8 + shadcn/ui.
No hardcoded data. Props: records[], skipped[], summary{}.
```

---

## 9. Color Tokens

```css
--color-primary: #294744;
--color-primary-light: #3eb489;
--color-primary-surface: #f0f7f5;
--color-text: #111827;
--color-text-muted: #6b7280;
--color-border: #e5e7eb;
--color-surface: #ffffff;
--color-background: #f9fafb;
--color-success: #16a34a;
--color-warning: #d97706;
--color-danger: #dc2626;
--color-info: #2563eb;
```

---

## 10. Animation Specifications

| Animation | Implementation |
|---|---|
| Drag-over highlight | `transition: border-color 150ms, background-color 150ms` |
| State transitions | Framer Motion `AnimatePresence` fade (200ms) |
| Step completion | Framer Motion scale + opacity |
| Button hover | `scale(1.01)` + shadow increase |
| Card entry | Fade-in + slide-up (150ms) |

Keep animations subtle — this is a data tool, not a marketing page.
