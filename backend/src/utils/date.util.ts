/**
 * Validates if a string is parseable as a valid date.
 */
export function isValidDate(dateStr: string): boolean {
  if (!dateStr) return false;
  const timestamp = Date.parse(dateStr);
  return !isNaN(timestamp);
}
