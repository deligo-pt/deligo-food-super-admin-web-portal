import { ORDER_STATUS, PAYMENT_STATUS, REFUND_STATUS } from "@/consts/order.const";
import { TOrder } from "@/types/order.type";

export type TRefundAction = "refund" | "retry" | "reconcile";

export const REFUND_ACTION_LABEL: Record<TRefundAction, string> = {
  refund: "refund",
  retry: "retry_refund",
  reconcile: "reconcile_refund",
};

/**
 * The one refund step an admin may take on this order, or null.
 * UNKNOWN and IN_PROGRESS may already have moved money, so they are only ever
 * reconciled (a read at the gateway), never refunded again.
 */
export const getRefundAction = (
  order: Pick<TOrder, "orderStatus" | "isPaid" | "paymentStatus" | "refundStatus">,
): TRefundAction | null => {
  const { orderStatus, isPaid, paymentStatus, refundStatus } = order ?? {};

  if (
    refundStatus === REFUND_STATUS.UNKNOWN ||
    refundStatus === REFUND_STATUS.IN_PROGRESS
  )
    return "reconcile";

  const owed =
    (orderStatus === ORDER_STATUS.REJECTED ||
      orderStatus === ORDER_STATUS.CANCELED) &&
    isPaid === true &&
    paymentStatus === PAYMENT_STATUS.PAID;
  if (!owed) return null;

  if (refundStatus === REFUND_STATUS.PENDING) return "refund";
  if (refundStatus === REFUND_STATUS.FAILED) return "retry";
  return null;
};

type TRefundError = {
  statusCode?: number;
  errorKey?: string;
  message?: string;
  data?: unknown;
};

const ERROR_KEYS: Record<string, string> = {
  REFUND_OUTCOME_UNKNOWN: "refund_err_outcome_unknown",
  REFUND_ALREADY_IN_PROGRESS: "refund_err_in_progress",
  REFUND_FAILED_BY_GATEWAY: "refund_err_failed_by_gateway",
  PAYMENT_GATEWAY_TEMP_UNAVAILABLE_502: "refund_err_gateway_down",
  REFUND_RECONCILE_INCONCLUSIVE: "refund_err_inconclusive",
};

/** What to tell the admin after a refused or unanswered refund / reconcile. */
export const refundErrorText = (
  res: TRefundError,
  t: (key: string) => string,
): string => {
  // The backend's detail code sits in the error body's own `data`
  const code = (res.data as { data?: { code?: string } } | null)?.data?.code;
  if (code === "ATTEMPT_TOO_RECENT") return t("refund_err_too_recent");

  const key = res.errorKey && ERROR_KEYS[res.errorKey];
  if (key) return t(key);

  // No HTTP answer at all: the request may still have reached the gateway
  if (!res.statusCode) return t("refund_err_no_answer");
  return res.message || t("something_went_wrong");
};
