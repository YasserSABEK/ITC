/**
 * normalizes a phone number to a canonical dummy email format for Supabase authentication.
 * E.g., "0555123456" -> "0555123456@itc.school"
 */
export function normalizePhoneToEmail(phone: string): string {
  const cleaned = phone.replace(/\s+/g, '').trim();
  return `${cleaned}@itc.school`;
}

/**
 * Validates if the phone number matches Algerian formats:
 * - Exactly 10 digits
 * - Starts with '0' followed by '5', '6', or '7' (e.g. 05, 06, 07)
 */
export function isValidAlgerianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\s+/g, '').trim();
  const phoneRegex = /^0[567]\d{8}$/;
  return phoneRegex.test(cleaned);
}
