# Testing Strategy

## GrowEasy AI Lead Importer

---

## 1. Testing Philosophy

We test what matters. Every test should answer: "Will this break in production?"

**Do test:**
- CSV parsing edge cases
- Key normalization logic
- Batch size calculations
- Prompt structure correctness
- Zod schema validation
- Skip logic (no email + no mobile)
- Enum validation
- Date validation
- Error handling paths

**Do NOT test:**
- Gemini's AI capabilities (integration, not unit)
- Express framework behavior
- PapaParse internals
- shadcn/ui components

---

## 2. Backend Tests (Jest + ts-jest)

### Setup

```bash
npm install --save-dev jest ts-jest @types/jest
```

```json
// jest.config.ts
export default {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
};
```

---

### 2.1 csv/parser.service.test.ts

```typescript
describe('parseCSV', () => {
  it('parses a valid CSV buffer into rows', async () => {
    const csv = 'name,email\nJohn,john@example.com\n';
    const buffer = Buffer.from(csv);
    const rows = await parseCSV(buffer);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({ name: 'John', email: 'john@example.com' });
  });

  it('throws EMPTY_CSV for a header-only CSV', async () => {
    const csv = 'name,email\n';
    const buffer = Buffer.from(csv);
    await expect(parseCSV(buffer)).rejects.toThrow('EMPTY_CSV');
  });

  it('skips empty rows between data rows', async () => {
    const csv = 'name,email\nJohn,john@test.com\n\nSarah,sarah@test.com\n';
    const buffer = Buffer.from(csv);
    const rows = await parseCSV(buffer);
    expect(rows).toHaveLength(2);
  });

  it('handles CSV with quoted commas', async () => {
    const csv = 'name,note\nJohn,"Interested, very keen"\n';
    const buffer = Buffer.from(csv);
    const rows = await parseCSV(buffer);
    expect(rows[0]?.note).toBe('Interested, very keen');
  });

  it('handles UTF-8 BOM character', async () => {
    const csv = '\uFEFFname,email\nJohn,john@test.com\n';
    const buffer = Buffer.from(csv);
    const rows = await parseCSV(buffer);
    expect(rows[0]?.name).toBe('John');
  });
});
```

---

### 2.2 csv/normalizer.service.test.ts

```typescript
describe('normalizeKey', () => {
  it.each([
    ['Lead Name', 'lead_name'],
    ['EMAIL ADDRESS', 'email_address'],
    ['phone-number', 'phone_number'],
    ['  City  ', 'city'],
    ['crm_status', 'crm_status'],
  ])('normalizes "%s" → "%s"', (input, expected) => {
    expect(normalizeKey(input)).toBe(expected);
  });
});

describe('normalizeRows', () => {
  it('removes rows where all values are empty', () => {
    const rows = [
      { name: 'John', email: 'j@j.com' },
      { name: '', email: '' },
    ];
    const result = normalizeRows(rows as ParsedRow[]);
    expect(result).toHaveLength(1);
  });

  it('trims whitespace from values', () => {
    const rows = [{ name: '  John  ', email: '  j@j.com  ' }];
    const result = normalizeRows(rows as ParsedRow[]);
    expect(result[0]?.name).toBe('John');
    expect(result[0]?.email).toBe('j@j.com');
  });
});
```

---

### 2.3 csv/batch.service.test.ts

```typescript
describe('buildBatches', () => {
  it('splits 60 rows into 3 batches of 20', () => {
    const rows = Array(60).fill({ name: 'Test' }) as NormalizedRow[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(3);
    expect(batches[0]).toHaveLength(20);
    expect(batches[2]).toHaveLength(20);
  });

  it('handles last batch smaller than batch size', () => {
    const rows = Array(45).fill({ name: 'Test' }) as NormalizedRow[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(3);
    expect(batches[2]).toHaveLength(5);
  });

  it('handles exactly 1 row', () => {
    const rows = [{ name: 'Test' }] as NormalizedRow[];
    const batches = buildBatches(rows, 20);
    expect(batches).toHaveLength(1);
    expect(batches[0]).toHaveLength(1);
  });

  it('does not mutate input array', () => {
    const rows = Array(5).fill({ name: 'Test' }) as NormalizedRow[];
    const original = [...rows];
    buildBatches(rows, 2);
    expect(rows).toEqual(original);
  });
});
```

---

### 2.4 validators/crm.validator.test.ts

```typescript
describe('validateAIResponse', () => {
  const validRecord = {
    created_at: '2026-05-13T14:20:48',
    name: 'John Doe',
    email: 'john@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543210',
    company: 'GrowEasy',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    crm_note: 'Test note',
    data_source: '',
    possession_time: '',
    description: '',
  };

  it('accepts a valid record', () => {
    const result = validateAIResponse({ records: [validRecord] });
    expect(result).toHaveLength(1);
  });

  it('rejects invalid crm_status', () => {
    const invalid = { ...validRecord, crm_status: 'INVALID_STATUS' };
    expect(() => validateAIResponse({ records: [invalid] })).toThrow();
  });

  it('accepts empty string for crm_status', () => {
    const empty = { ...validRecord, crm_status: '' };
    const result = validateAIResponse({ records: [empty] });
    expect(result[0]?.crm_status).toBe('');
  });

  it('rejects invalid data_source', () => {
    const invalid = { ...validRecord, data_source: 'facebook_ads' };
    expect(() => validateAIResponse({ records: [invalid] })).toThrow();
  });

  it('accepts all 4 valid crm_status values', () => {
    const statuses = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];
    for (const status of statuses) {
      const record = { ...validRecord, crm_status: status };
      expect(() => validateAIResponse({ records: [record] })).not.toThrow();
    }
  });
});
```

---

### 2.5 mappers/crm.mapper.test.ts

```typescript
describe('mapToCRMRecord', () => {
  it('skips records with no email and no mobile', () => {
    const raw = makeValidCRMRecord({ email: '', mobile_without_country_code: '' });
    const { record, skipped } = mapToCRMRecord(raw, {});
    expect(record).toBeNull();
    expect(skipped).not.toBeNull();
    expect(skipped?.reason).toContain('No email or mobile');
  });

  it('does not skip records with only email', () => {
    const raw = makeValidCRMRecord({ email: 'j@j.com', mobile_without_country_code: '' });
    const { record } = mapToCRMRecord(raw, {});
    expect(record).not.toBeNull();
  });

  it('does not skip records with only mobile', () => {
    const raw = makeValidCRMRecord({ email: '', mobile_without_country_code: '9876543210' });
    const { record } = mapToCRMRecord(raw, {});
    expect(record).not.toBeNull();
  });
});
```

---

### 2.6 ai/prompt.service.test.ts

```typescript
describe('buildExtractionPrompt', () => {
  it('includes all 5 data source values in prompt', () => {
    const prompt = buildExtractionPrompt([{ name: 'Test' }]);
    expect(prompt).toContain('leads_on_demand');
    expect(prompt).toContain('meridian_tower');
    expect(prompt).toContain('eden_park');
    expect(prompt).toContain('varah_swamy');
    expect(prompt).toContain('sarjapur_plots');
  });

  it('includes all 4 crm_status values in prompt', () => {
    const prompt = buildExtractionPrompt([{ name: 'Test' }]);
    expect(prompt).toContain('GOOD_LEAD_FOLLOW_UP');
    expect(prompt).toContain('DID_NOT_CONNECT');
    expect(prompt).toContain('BAD_LEAD');
    expect(prompt).toContain('SALE_DONE');
  });

  it('includes record count in prompt', () => {
    const rows = [{ name: 'A' }, { name: 'B' }] as NormalizedRow[];
    const prompt = buildExtractionPrompt(rows);
    expect(prompt).toContain('2');
  });

  it('includes serialized records', () => {
    const rows = [{ lead_name: 'Rajveer', phone: '9876543210' }] as NormalizedRow[];
    const prompt = buildExtractionPrompt(rows);
    expect(prompt).toContain('Rajveer');
    expect(prompt).toContain('9876543210');
  });
});
```

---

### 2.7 utils/email.util.test.ts

```typescript
describe('isValidEmail', () => {
  it.each([
    ['john@example.com', true],
    ['j+tag@domain.co.in', true],
    ['', false],
    ['not-an-email', false],
    ['missing@', false],
    ['@domain.com', false],
  ])('validates "%s" → %s', (email, expected) => {
    expect(isValidEmail(email)).toBe(expected);
  });
});
```

---

## 3. Frontend Tests (React Testing Library)

### 3.1 UploadCard.test.tsx

```typescript
describe('UploadCard', () => {
  it('renders upload instructions', () => {
    render(<UploadCard onFileSelected={vi.fn()} />);
    expect(screen.getByText(/Drag & drop/i)).toBeInTheDocument();
  });

  it('shows error for non-CSV file', async () => {
    render(<UploadCard onFileSelected={vi.fn()} />);
    const file = new File(['content'], 'test.txt', { type: 'text/plain' });
    const input = screen.getByTestId('file-input');
    await userEvent.upload(input, file);
    expect(screen.getByText(/CSV files/i)).toBeInTheDocument();
  });
});
```

### 3.2 ImportWorkflow.test.tsx (Integration)

```typescript
describe('ImportWorkflow', () => {
  it('shows preview after valid CSV upload', async () => {
    render(<ImportWorkflow />);
    const csv = 'name,email\nJohn,john@test.com';
    const file = new File([csv], 'leads.csv', { type: 'text/csv' });
    const input = screen.getByTestId('file-input');
    await userEvent.upload(input, file);
    expect(await screen.findByText(/leads.csv/i)).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('calls API only after confirm click', async () => {
    const mockApi = vi.fn().mockResolvedValue({ success: true, records: [], summary: {} });
    // ... setup mock, verify API not called until button click
  });
});
```

---

## 4. Running Tests

```bash
# Backend
cd backend
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage

# Frontend
cd frontend
npm test
```

---

## 5. Test Coverage Targets

| Module | Target |
|---|---|
| parser.service | 90%+ |
| normalizer.service | 95%+ |
| batch.service | 95%+ |
| prompt.service | 85%+ |
| crm.validator | 90%+ |
| crm.mapper | 90%+ |
| error.middleware | 85%+ |

AI integration tests (calling actual Gemini) are excluded from automated CI — they run manually to avoid API costs.
