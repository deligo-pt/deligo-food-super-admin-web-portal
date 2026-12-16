// A vendor agreement version can be published only when its clause bodies
// contain all four rank placeholders, exactly spelled, in any clause
// (FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md section 3.2).

export const RANK_PLACEHOLDERS = [
  "{{rankCode}}",
  "{{commissionRate}}",
  "{{commissionBasis}}",
  "{{minProductDiscount}}",
] as const;

export type TRankPlaceholder = (typeof RANK_PLACEHOLDERS)[number];

type TPartsLike = { clauses?: { bodyHtml?: string; showPosPaymentWidget?: boolean }[] }[] | undefined;

/** All clause bodies as one string. */
const allBodies = (parts: TPartsLike) =>
  (parts ?? []).flatMap((p) => p.clauses ?? []).map((c) => c.bodyHtml ?? "").join("\n");

/** Placeholders that appear in no clause body. */
export const findMissingRankPlaceholders = (parts: TPartsLike): TRankPlaceholder[] => {
  const text = allBodies(parts);
  return RANK_PLACEHOLDERS.filter((ph) => !text.includes(ph));
};

/** True when some clause is marked to hold the POS choice. */
export const hasPosPaymentWidget = (parts: TPartsLike): boolean =>
  (parts ?? []).some((p) => (p.clauses ?? []).some((c) => c.showPosPaymentWidget));

export const isVendorAgreementType = (type?: string) => type === "INITIAL_VENDOR_AGREEMENT";
