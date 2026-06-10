/** Normalize user input to E.164 (defaults to India +91). */
export const normalizePhoneE164 = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Phone number is required");

  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D+/g, "");
  if (!digits) throw new Error("Phone number is required");

  if (hasPlus || digits.length > 10) {
    return `+${digits}`;
  }

  const local = digits.replace(/^0+/, "");
  return `+91${local}`;
};
