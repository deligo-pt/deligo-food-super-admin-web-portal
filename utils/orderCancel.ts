import { ORDER_STATUS } from "@/consts/order.const";
import { TOrder } from "@/types/order.type";

export const CANCEL_REASON_MIN = 10;
export const CANCEL_REASON_MAX = 500;

const WAITING_FOR_RIDER = [
  ORDER_STATUS.AWAITING_PARTNER,
  ORDER_STATUS.REASSIGNMENT_NEEDED,
  ORDER_STATUS.DISPATCHING,
];

/** An admin may cancel only a paid delivery that is still waiting for a rider. */
export const canAdminCancel = (
  order: Pick<
    TOrder,
    "fulfillmentType" | "isPaid" | "deliveryPartnerId" | "orderStatus"
  >,
): boolean =>
  order?.fulfillmentType === "DELIVERY" &&
  order.isPaid === true &&
  !order.deliveryPartnerId &&
  WAITING_FOR_RIDER.includes(order.orderStatus);
