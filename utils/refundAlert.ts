const REFUND_ALERT_TYPES = ["REFUND_PENDING", "REFUND_OUTCOME_UNKNOWN"];

/**
 * The order page for a refund alert, or null for any other.
 * `public/firebase-messaging-sw.js` can't import this and repeats the types.
 */
export const refundAlertLink = (
  data?: Record<string, string> | null,
): string | null =>
  data?.orderId && REFUND_ALERT_TYPES.includes(data.type)
    ? `/admin/all-orders/${data.orderId}`
    : null;
