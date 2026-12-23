import type { TPayout } from "@/types/payout.type";

type PayoutMoney = Partial<Pick<TPayout, "amount" | "includedOrders" | "sdrAmount">>;

const cents = (value?: number) => Math.round((Number(value) || 0) * 100);

/**
 * What a payout is made of, in cents:
 * subtotal (gross sales - platform fee; the tax is already inside the gross
 * sales) + SDR refund = total. Used by the payout pages and the invoice, so
 * they always show the same amount.
 *
 * The backend's `amount` is the total, except on older payouts, where it
 * leaves the SDR refund out: those get it added here.
 */
export function payoutBreakdown(payout: PayoutMoney) {
  const orders = payout.includedOrders ?? [];
  const amount = cents(payout.amount);
  // The SDR is on the orders, on the payout (`sdrAmount`), or repeated on both.
  const sdr =
    orders.reduce((sum, o) => sum + cents(o.sdrReimbursement), 0) || cents(payout.sdrAmount);
  // Without orders (some fleet manager payouts) there is only the amount.
  const subtotal = orders.length
    ? orders.reduce((sum, o) => sum + cents(o.grossEarnings) - cents(o.platformDeduction), 0)
    : amount - sdr;
  const total = amount === subtotal ? subtotal + sdr : amount;
  return { subtotal, sdr, total, matches: subtotal + sdr === total };
}

/** The payout's total in euros. */
export const payoutNet = (payout: PayoutMoney): number => payoutBreakdown(payout).total / 100;
