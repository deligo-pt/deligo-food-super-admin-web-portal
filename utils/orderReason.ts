/** Reasons the backend writes as a code, and the words we show for them. */
const REASON_KEYS: Record<string, string> = {
  AUTO_REJECT_INSUFFICIENT_STOCK: "reason_auto_reject_insufficient_stock",
};

/** A reject reason or history note for display; text a person wrote is unchanged. */
export const orderReasonText = (
  reason: string,
  t: (key: string) => string,
): string => {
  const key = REASON_KEYS[reason.trim()];
  return key ? t(key) : reason;
};
