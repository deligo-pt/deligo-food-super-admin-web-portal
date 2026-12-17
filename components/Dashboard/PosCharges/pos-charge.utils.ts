import { TPosCharge, TPosChargeStatus } from "@/types/vendor-rank.type";

export const euro = (n?: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(Number(n) || 0);

/** Unpaid part that a waive would clear. */
export const outstandingOf = (c: TPosCharge) =>
  Math.max(0, Number(c.totalAmount || 0) - Number(c.collectedAmount || 0) - Number(c.waivedAmount || 0));

export const canWaive = (c: TPosCharge) =>
  (c.status === "DUE" || c.status === "PARTIAL") && outstandingOf(c) > 0;

/** weekStart is a plain date (YYYY-MM-DD); format it without a timezone shift. */
const parseDay = (d: string) => {
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, day || 1));
};

export const formatDay = (d?: string) =>
  d
    ? parseDay(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
    : "—";

export const formatMonth = (d?: string) =>
  d ? parseDay(d).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "—";

export const formatDateTime = (d?: string) =>
  d
    ? new Date(d).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const STATUS_STYLES: Record<TPosChargeStatus, string> = {
  DUE: "bg-amber-100 text-amber-700",
  PARTIAL: "bg-blue-100 text-blue-700",
  PAID: "bg-green-100 text-green-700",
  WAIVED: "bg-gray-100 text-gray-600",
};

export const STATUS_KEYS: Record<TPosChargeStatus, string> = {
  DUE: "pos_status_due",
  PARTIAL: "pos_status_partial",
  PAID: "pos_status_paid",
  WAIVED: "pos_status_waived",
};

export const vendorOf = (c: TPosCharge) => {
  const v = c.vendorId;
  if (!v || typeof v === "string")
    return { userId: typeof v === "string" ? v : "", business: "", owner: "", isBranch: false };
  // A branch is named by its `branchName`; its `businessName` is the main vendor's.
  const branchName = v.businessDetails?.branchName?.trim();
  const isBranch = v.role === "SUB_VENDOR" || (!v.role && !!branchName);
  return {
    userId: v.userId,
    isBranch,
    business: (isBranch && branchName) || v.businessDetails?.businessName || "",
    owner: [v.name?.firstName, v.name?.lastName].filter(Boolean).join(" "),
  };
};
