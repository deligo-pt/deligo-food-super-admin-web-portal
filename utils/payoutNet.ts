import type { TPayout } from "@/types/payout.type";

/**
 * A payout's net payout, as the backend sends it per order: the sum of
 * `includedOrders[].netPayout` (which includes the SDR refund on older
 * payouts, whose `amount` leaves it out) plus the payout's own `sdrAmount`
 * (newer payouts, where the SDR isn't on the orders). A payout without orders (e.g. some fleet
 * manager payouts) has only `amount`, which is then its net payout.
 */
export function payoutNet(payout: Pick<TPayout, "amount" | "includedOrders" | "sdrAmount">): number {
  const orders = payout.includedOrders ?? [];
  if (!orders.length) return Number(payout.amount) || 0;
  // Newer payouts book the SDR on the payout (`sdrAmount`) instead of the orders.
  const cents = orders.reduce(
    (sum, o) => sum + Math.round((Number(o.netPayout) || 0) * 100),
    Math.round((Number(payout.sdrAmount) || 0) * 100),
  );
  return cents / 100;
}
