export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function normalizeE164(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const digits = digitsOnly(trimmed);
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

export function waMeLink(e164: string): string {
  return `https://wa.me/${digitsOnly(e164)}`;
}

export function waChatLink(e164: string, text?: string): string {
  const base = `https://wa.me/${digitsOnly(e164)}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}
