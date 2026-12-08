import type { TPayout } from "@/types/payout.type";

/**
 * A payout's net payout, as the backend sends it per order: the sum of
 * `includedOrders[].netPayout` (which includes the SDR refund; the payout's
 * own `amount` leaves it out). A payout without orders (e.g. some fleet
 * manager payouts) has only `amount`, which is then its net payout.
 */
export function payoutNet(payout: Pick<TPayout, "amount" | "includedOrders">): number {
  const orders = payout.includedOrders ?? [];
  if (!orders.length) return Number(payout.amount) || 0;
  const cents = orders.reduce((sum, o) => sum + Math.round((Number(o.netPayout) || 0) * 100), 0);
  return cents / 100;
}
