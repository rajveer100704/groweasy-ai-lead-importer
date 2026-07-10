/**
 * Simple email validation helper.
 */
export function isValidEmail(email: string): boolean {
  if (!email) return false;
  const cleaned = email.trim();
  if (cleaned.length === 0) return false;
  
  // Basic regex for email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(cleaned);
}
