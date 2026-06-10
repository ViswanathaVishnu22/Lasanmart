/**
 * Phone-number helpers. Firebase Phone Auth requires E.164 ("+<country><number>").
 *
 * The login screen accepts raw user input (with or without spaces, dashes, or a
 * leading 0). We default to India (+91) when no country code is supplied,
 * because LaSan Mart's primary market is India — change `DEFAULT_COUNTRY_CODE`
 * here if that changes.
 */

const DEFAULT_COUNTRY_CODE = "+91";

/**
 * Strip all non-digit characters except a leading `+`.
 */
const stripFormatting = (raw: string): string => {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D+/g, "");
  return hasPlus ? `+${digits}` : digits;
};

/**
 * Normalize arbitrary user input into a strict E.164 string.
 *
 * @throws Error if the input cannot be parsed into something plausible.
 */
export const toE164 = (raw: string, defaultCountryCode: string = DEFAULT_COUNTRY_CODE): string => {
  if (!raw) {
    throw new Error("Phone number is required");
  }

  const cleaned = stripFormatting(raw);

  if (cleaned.startsWith("+")) {
    if (cleaned.length < 8 || cleaned.length > 16) {
      throw new Error("Phone number length looks invalid");
    }
    return cleaned;
  }

  // Drop a single leading 0 (common in India when users type "09876543210").
  const localPart = cleaned.replace(/^0+/, "");

  if (localPart.length < 6) {
    throw new Error("Phone number is too short");
  }

  return `${defaultCountryCode}${localPart}`;
};

/**
 * Non-throwing validity check — handy for disabling the Send-OTP button.
 */
export const isValidPhone = (raw: string): boolean => {
  try {
    toE164(raw);
    return true;
  } catch {
    return false;
  }
};

/**
 * Human-friendly masked rendering for the "OTP sent to ******1234" hint.
 */
export const maskPhone = (e164: string): string => {
  if (e164.length <= 4) return e164;
  return `${e164.slice(0, 3)}******${e164.slice(-4)}`;
};
