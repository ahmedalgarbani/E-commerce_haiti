import { toLatinDigits } from './arabic.js';

/** Length and shape of national mobile numbers we can check precisely. */
const NATIONAL_MOBILE: Record<string, RegExp> = {
  '967': /^7[01378]\d{7}$/,
  '966': /^5\d{8}$/,
  '971': /^5\d{8}$/,
};

/**
 * Turns what a person typed into international digits without "+", as WhatsApp links need.
 * A number without a country code is read as a local one. Returns null when it cannot be a phone number.
 */
export function normalizePhone(input: string, countryCode: string): string | null {
  const typed = toLatinDigits(input).trim();
  const isInternational = /^(\+|00)/.test(typed);
  let digits = typed.replace(/\D/g, '');
  if (isInternational && typed.startsWith('00')) digits = digits.slice(2);

  const nationalPattern = NATIONAL_MOBILE[countryCode];
  if (!isInternational) {
    const national = digits.replace(/^0+/, '');
    if (nationalPattern?.test(national)) return countryCode + national;
    if (!digits.startsWith(countryCode)) {
      return !nationalPattern && /^\d{6,12}$/.test(national) ? countryCode + national : null;
    }
  }

  if (digits.startsWith(countryCode) && nationalPattern) {
    const national = digits.slice(countryCode.length).replace(/^0+/, '');
    return nationalPattern.test(national) ? countryCode + national : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}
