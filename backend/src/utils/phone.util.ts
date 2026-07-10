/**
 * Normalizes phone numbers by stripping formatting characters.
 * Keeps only digits, and optionally a leading plus sign (+).
 * If the number starts with +91 or 91, strips the country code to yield local digits.
 */
export function normalizePhone(phone: string): string {
  if (!phone) return '';
  
  // Strip spaces, dashes, parentheses
  let cleaned = phone.replace(/[\s\-\(\)]/g, '');
  
  // If it starts with +91, remove it
  if (cleaned.startsWith('+91')) {
    cleaned = cleaned.substring(3);
  } else if (cleaned.startsWith('91') && cleaned.length > 10) {
    // If it starts with 91 followed by standard 10 digit number
    cleaned = cleaned.substring(2);
  }
  
  // Strip any remaining non-digit characters
  cleaned = cleaned.replace(/\D/g, '');
  
  return cleaned;
}
