/**
 * A typed price → its number: "4.5", "4,50", "€4,50", ".5", "1.234,50".
 * NaN when it isn't one, or is unclear: "1,234" could be 1.234 or 1234.
 */
export function parsePrice(raw: string): number {
  const text = raw.trim().replace(/^€\s*|\s*€$/g, "");
  // "4." while typing 4.5 is 4.
  if (/^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/.test(text)) return Number(text.replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(text)) return Number(text.replace(/\./g, "").replace(",", "."));
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(text)) return Number(text.replace(/,/g, ""));
  return NaN;
}
