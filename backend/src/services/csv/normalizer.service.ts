import { ParsedRow, NormalizedRow } from '../../types';

/**
 * Normalizes a single key name to lowercase with underscores.
 */
export function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .trim()
    .replace(/[\s\-]+/g, '_')      // Replace spaces and hyphens with underscores
    .replace(/[^a-z0-9_]/g, '');   // Remove any special characters except letters, digits, and underscores
}

/**
 * Normalizes a set of parsed rows by normalizing keys and trimming values.
 */
export function normalizeRows(rows: ParsedRow[]): NormalizedRow[] {
  const normalized: NormalizedRow[] = [];

  for (const row of rows) {
    const newRow: NormalizedRow = {};
    let hasData = false;

    for (const [key, value] of Object.entries(row)) {
      const normKey = normalizeKey(key);
      const trimmedVal = value ? value.trim() : '';
      if (trimmedVal !== '') {
        hasData = true;
      }
      newRow[normKey] = trimmedVal;
    }

    if (hasData) {
      normalized.push(newRow);
    }
  }

  return normalized;
}
