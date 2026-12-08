/**
 * Phone helpers shared by the RSVP form, the server and the admin dashboard.
 * Numbers are stored as digits only, in international format (e.g. 237670151973),
 * so "670 151 973", "+237 670151973" and "00237670151973" all match.
 */

const COUNTRY_CODE = "237"; // Cameroon

export function normalizePhone(input: string): string | null {
  const raw = String(input ?? "").trim();
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("00")) digits = digits.slice(2);
  // Local Cameroon number (9 digits, mobiles start with 6, landlines with 2)
  if (digits.length === 9 && /^[26]/.test(digits)) digits = COUNTRY_CODE + digits;
  // Local number typed with a leading 0
  if (digits.length === 10 && digits.startsWith("0") && /^0[26]/.test(digits)) digits = COUNTRY_CODE + digits.slice(1);
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

/** 237670151973 → +237 670 151 973 */
export function formatPhone(digits: string | null | undefined): string {
  if (!digits) return "";
  if (digits.startsWith(COUNTRY_CODE) && digits.length === 12) {
    const n = digits.slice(3);
    return `+${COUNTRY_CODE} ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  }
  return `+${digits}`;
}
