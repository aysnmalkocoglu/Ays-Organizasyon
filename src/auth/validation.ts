export const PASSWORD_MIN_LENGTH = 8;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HAS_LETTER_RE = /\p{L}/u;
const HAS_DIGIT_RE = /\d/;

export interface PasswordValidationResult {
  valid: boolean;
  hasMinLength: boolean;
  hasLetter: boolean;
  hasDigit: boolean;
}

export function validateEmailAddress(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254) return false;
  return EMAIL_RE.test(trimmed);
}

/**
 * Validates password against configured Supabase policy:
 * - Minimum 8 characters (allows long passwords)
 * - At least one letter (uppercase not required)
 * - At least one digit (special character not required)
 */
export function validatePasswordRules(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= PASSWORD_MIN_LENGTH;
  const hasLetter = HAS_LETTER_RE.test(password);
  const hasDigit = HAS_DIGIT_RE.test(password);
  return {
    valid: hasMinLength && hasLetter && hasDigit,
    hasMinLength,
    hasLetter,
    hasDigit,
  };
}

export function passwordsMatch(password: string, confirmPassword: string): boolean {
  return password.length > 0 && password === confirmPassword;
}
