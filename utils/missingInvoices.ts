import type { TMissingInvoice } from "@/types/missing-invoice.type";

/**
 * The invoice may already exist in DigitalGest, so these must never be sent
 * again from the panel. The backend skips them too.
 */
export const needsManualCheck = (order: TMissingInvoice) =>
  ["UNKNOWN", "PROCESSING"].includes(order.invoiceSync?.state ?? "");

const textsIn = (value: unknown): string[] => {
  if (typeof value === "string") return value.trim() ? [value.trim()] : [];
  if (value && typeof value === "object")
    return Object.values(value).flatMap(textsIn);
  return [];
};

/**
 * `syncError` is plain text, a quoted text, or DigitalGest's answer as JSON:
 * `{"code":"400","message":"Validation failed.","errors":{…}}`. The details in
 * `errors` say what is wrong; `message` alone often doesn't.
 */
export const syncErrorText = (syncError?: string | null): string => {
  if (!syncError) return "";

  let value: unknown;
  try {
    value = JSON.parse(syncError);
  } catch {
    return syncError;
  }

  if (!value || typeof value !== "object")
    return textsIn(value)[0] ?? syncError;

  const { errors, message } = value as { errors?: unknown; message?: unknown };
  const details = textsIn(errors);
  return (details.length ? details : textsIn(message)).join(" · ") || syncError;
};
