import { describe, test, expect } from 'vitest';
import { normalizePhoneToEmail, isValidAlgerianPhone } from './auth-utils';

describe('Auth Utilities', () => {
  describe('normalizePhoneToEmail', () => {
    test('correctly maps phone number to dummy email', () => {
      expect(normalizePhoneToEmail('0555123456')).toBe('0555123456@itc.school');
      expect(normalizePhoneToEmail(' 0777123456 ')).toBe('0777123456@itc.school');
    });
  });

  describe('isValidAlgerianPhone', () => {
    test('returns true for valid mobile networks', () => {
      expect(isValidAlgerianPhone('0555123456')).toBe(true);
      expect(isValidAlgerianPhone('0666123456')).toBe(true);
      expect(isValidAlgerianPhone('0777123456')).toBe(true);
    });

    test('returns false for invalid structures or prefixes', () => {
      expect(isValidAlgerianPhone('1555123456')).toBe(false); // bad start
      expect(isValidAlgerianPhone('055512345')).toBe(false);  // too short (9 digits)
      expect(isValidAlgerianPhone('05551234567')).toBe(false); // too long (11 digits)
      expect(isValidAlgerianPhone('abcdefghij')).toBe(false);  // non-numeric
    });
  });
});
