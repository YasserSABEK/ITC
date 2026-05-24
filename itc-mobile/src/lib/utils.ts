/**
 * Normalizes Arabic-Indic numerals (٠١٢٣٤٥٦٧٨٩) to standard Western Arabic numerals (0123456789).
 */
export function normalizeArabicNumerals(str: string): string {
  const arabicRules = [/٠/g, /١/g, /٢/g, /٣/g, /٤/g, /٥/g, /٦/g, /٧/g, /٨/g, /٩/g];
  let result = str;
  for (let i = 0; i < 10; i++) {
    result = result.replace(arabicRules[i], String(i));
  }
  return result;
}

/**
 * Normalizes Algerian phone numbers to standard 10-digit format starting with '0' (e.g. 0657504902)
 */
export function normalizeAlgerianPhone(phone: string): string | null {
  if (!phone) return null;

  // 1. Normalize Arabic numerals
  let clean = normalizeArabicNumerals(phone);

  // 2. Remove all non-numeric characters
  clean = clean.replace(/\D/g, '');

  // 3. Handle 213 prefix: 213657504902 -> 0657504902
  if (clean.startsWith('213')) {
    clean = '0' + clean.substring(3);
  }

  // 4. Must be a 10 digit number starting with '0'
  const regex = /^0\d{9}$/;
  if (regex.test(clean)) {
    return clean;
  }

  return null;
}

/**
 * Maps normalized Algerian phone to ITC local auth email structure.
 * E.g., 0657504902 -> 0657504902@itc.local
 */
export function phoneToEmail(normalizedPhone: string): string {
  return `${normalizedPhone}@itc.local`;
}
