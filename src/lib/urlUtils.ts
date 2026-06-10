/** Returns a normalized http(s) URL or null if invalid. */
export const parseHttpUrl = (value: string): string | null => {
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.href;
  } catch {
    return null;
  }
};

export const openExternalUrl = (value: string): boolean => {
  const href = parseHttpUrl(value);
  if (!href) return false;
  window.open(href, "_blank", "noopener,noreferrer");
  return true;
};
