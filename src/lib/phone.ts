/**
 * Kenyan mobile phone validation + normalisation.
 * Accepts: 07XXXXXXXX, 01XXXXXXXX, +2547XXXXXXXX, +2541XXXXXXXX, 2547XXXXXXXX, 2541XXXXXXXX
 * Returns the normalised international form (254XXXXXXXXX) or null if invalid.
 */
export function normalizeKenyanPhone(input: string | undefined | null): string | null {
  if (!input) return null;
  const digits = String(input).replace(/[\s\-().]/g, "").replace(/^\+/, "");

  // 07XXXXXXXX / 01XXXXXXXX
  let m = digits.match(/^0([71])(\d{8})$/);
  if (m) return `254${m[1]}${m[2]}`;

  // 2547XXXXXXXX / 2541XXXXXXXX
  m = digits.match(/^254([71])(\d{8})$/);
  if (m) return `254${m[1]}${m[2]}`;

  // 7XXXXXXXX / 1XXXXXXXX (missing leading zero)
  m = digits.match(/^([71])(\d{8})$/);
  if (m) return `254${m[1]}${m[2]}`;

  return null;
}

/** True when the raw input is a valid Kenyan mobile number in any accepted format. */
export function isValidKenyanPhone(input: string): boolean {
  return normalizeKenyanPhone(input) !== null;
}

/** Human display format: 0712 345 678 */
export function displayPhone(normalized: string): string {
  const m = normalized.match(/^254(\d{3})(\d{3})(\d{3})$/);
  if (!m) return normalized;
  return `0${m[1]} ${m[2]} ${m[3]}`;
}
