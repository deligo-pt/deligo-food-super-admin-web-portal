export const ORDER_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  PREPARING: "PREPARING",
  READY_FOR_PICKUP: "READY_FOR_PICKUP",
  AWAITING_PARTNER: "AWAITING_PARTNER",
  DISPATCHING: "DISPATCHING",
  ASSIGNED: "ASSIGNED",
  REASSIGNMENT_NEEDED: "REASSIGNMENT_NEEDED",
  PICKED_UP: "PICKED_UP",
  ON_THE_WAY: "ON_THE_WAY",
  DELIVERED: "DELIVERED",
  CANCELED: "CANCELED",
};

export const ORDER_TYPE = {
  ASAP: "ASAP",
  SCHEDULED: "SCHEDULED",
};

export const REFUND_STATUS = {
  NOT_APPLICABLE: 'NOT_APPLICABLE', // no refund was ever owed for this order
  PENDING: 'PENDING', // refund owed, gateway call not attempted/completed yet
  IN_PROGRESS: 'IN_PROGRESS', // sent to the gateway, no answer yet
  REFUNDED: 'REFUNDED', // gateway refund (or void) succeeded
  FAILED: 'FAILED', // no money moved, the refund can be retried
  UNKNOWN: 'UNKNOWN', // money may have moved, a retry is blocked until reconciled
};

export const REFUND_STATUS_META: Record<
  string,
  { labelKey: string; className: string }
> = {
  [REFUND_STATUS.NOT_APPLICABLE]: {
    labelKey: "refund_state_not_applicable",
    className: "border-gray-200 bg-gray-50 text-gray-600",
  },
  [REFUND_STATUS.PENDING]: {
    labelKey: "refund_state_pending",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  [REFUND_STATUS.IN_PROGRESS]: {
    labelKey: "refund_state_in_progress",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  [REFUND_STATUS.REFUNDED]: {
    labelKey: "refund_state_refunded",
    className: "border-green-200 bg-green-50 text-green-700",
  },
  [REFUND_STATUS.FAILED]: {
    labelKey: "refund_state_failed",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  [REFUND_STATUS.UNKNOWN]: {
    labelKey: "refund_state_unknown",
    className: "border-purple-200 bg-purple-50 text-purple-700",
  },
};

export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
};

export const EXCEPTION_STATUS = {
  OPEN: "OPEN",
  ACKNOWLEDGED: "ACKNOWLEDGED",
  RESOLVED: "RESOLVED",
} as const;

export const EXCEPTION_RESOLUTION = {
  RIDER_CONTINUES: "RIDER_CONTINUES",
  FALSE_ALARM: "FALSE_ALARM",
} as const;
