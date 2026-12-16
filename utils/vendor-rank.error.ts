/* eslint-disable @typescript-eslint/no-explicit-any */

// errorKeys from the vendor-rank, approval and agreement-version APIs
// (FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md, sections 3.1, 3.2, 3.4, 3.8).
// Each maps to a translation key, so screens branch on the key, not the wording.
const RANK_ERROR_KEYS: Record<string, string> = {
  VENDOR_RANK_CODE_ALREADY_EXISTS: "err_vendor_rank_code_exists",
  VENDOR_RANK_IN_USE: "err_vendor_rank_in_use",
  VENDOR_RANK_INACTIVE: "err_vendor_rank_inactive",
  VENDOR_RANK_CHANGED_CONCURRENTLY: "err_vendor_rank_changed_concurrently",
  VENDOR_RANK_REQUIRED_FOR_APPROVAL: "err_vendor_rank_required_for_approval",
  AGREEMENT_VERSION_MISSING_RANK_PLACEHOLDERS: "err_agreement_missing_rank_placeholders",
  AGREEMENT_VERSION_INCOMPLETE: "err_agreement_version_incomplete",
  USE_BLOCK_STATUS_ENDPOINT: "err_use_block_status_endpoint",
};

/** The key can sit in different places depending on the response wrapper. */
export const getRankErrorKey = (result: any): string | undefined =>
  result?.errorKey ??
  result?.data?.errorKey ??
  result?.data?.errorSources?.[0]?.errorKey;

/**
 * One message for a failed request. Known keys use our translation;
 * `VENDOR_RANK_IN_USE` keeps the server message because it carries the count.
 */
export const getRankErrorMessage = (
  result: any,
  t: (key: string) => string,
  fallback: string,
): string => {
  const key = getRankErrorKey(result);
  if (key === "VENDOR_RANK_IN_USE" && result?.message) return result.message;
  if (key && RANK_ERROR_KEYS[key]) return t(RANK_ERROR_KEYS[key]);

  const sources = result?.data?.errorSources;
  if (Array.isArray(sources) && sources.length) {
    return sources.map((s: { message?: string }) => s?.message).filter(Boolean).join(" · ");
  }
  return result?.message || fallback;
};
