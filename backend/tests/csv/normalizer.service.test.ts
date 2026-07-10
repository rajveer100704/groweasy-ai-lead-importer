import { normalizeKey, normalizeRows } from '../../src/services/csv/normalizer.service';
import { ParsedRow } from '../../src/types';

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
