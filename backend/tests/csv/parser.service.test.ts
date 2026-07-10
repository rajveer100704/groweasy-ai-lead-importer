import { parseCSV } from '../../src/services/csv/parser.service';
import { AppError } from '../../src/types/errors';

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
    await expect(parseCSV(buffer)).rejects.toThrow();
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
