import { normalizePhoneE164 } from "../utils/phone.js";

/** Main admin mobiles — auto provider login after OTP + password. */
export const ADMIN_PHONE_DIGITS = ["919985810404", "917032360404"] as const;

export const isAdminPhone = (rawPhone: string): boolean => {
  try {
    const e164 = normalizePhoneE164(rawPhone);
    const digits = e164.replace(/\D/g, "");
    return ADMIN_PHONE_DIGITS.some((admin) => admin === digits || admin.endsWith(digits.slice(-10)));
  } catch {
    return false;
  }
};

export const adminDisplayName = (rawPhone: string): string => {
  const digits = normalizePhoneE164(rawPhone).replace(/\D/g, "");
  if (digits.endsWith("9985810404")) return "LaSan Mart Admin";
  if (digits.endsWith("7032360404")) return "LaSan Mart Admin";
  return "LaSan Mart Admin";
};
