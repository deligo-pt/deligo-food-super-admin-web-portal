/**
 * Portuguese phone numbers for vendors (backend "NUMBER RULES", 29 Nov 2026).
 *
 * A vendor, branch (sub-vendor) or fleet manager may use a PT mobile
 * (+351 91/92/93/96) or a PT landline (+351 21–29): always 9 digits after
 * +351. Customers and delivery partners stay mobile only.
 *
 * Landlines can't get an SMS code (`/profile/send-otp` refuses them), so they
 * stay unverified until an admin calls the number and verifies it.
 *
 * Kept free of imports so `scripts/verify-pt-phone.mjs` can run it as is.
 */

export type TPhoneKind = "MOBILE" | "LANDLINE";

const MOBILE = /^\+3519[1236]\d{7}$/;
const LANDLINE = /^\+3512[1-9]\d{7}$/;

/**
 * The number in `+351XXXXXXXXX` form, as far as it can be worked out: spaces,
 * dots, dashes and brackets go; 9 digits get +351; `00351…` and `351…` become
 * `+351…`. Anything else is returned cleaned but otherwise as typed, so the
 * check below can refuse it.
 */
export function normalizePtPhone(input: string | null | undefined): string {
    const raw = (input ?? "").trim();
    if (!raw) return "";
    const plus = raw.startsWith("+");
    const digits = raw.replace(/\D/g, "");
    if (!plus) {
        if (digits.length === 9) return `+351${digits}`;
        if (digits.startsWith("00351")) return `+${digits.slice(2)}`;
        if (digits.startsWith("351") && digits.length === 12) return `+${digits}`;
    }
    return `+${digits}`;
}

export const isPtMobile = (value: string | null | undefined) => MOBILE.test(normalizePtPhone(value));
export const isPtLandline = (value: string | null | undefined) => LANDLINE.test(normalizePtPhone(value));
/** Allowed for a vendor: PT mobile or PT landline. */
export const isAllowedVendorPhone = (value: string | null | undefined) =>
    isPtMobile(value) || isPtLandline(value);

export function phoneKind(value: string | null | undefined): TPhoneKind | null {
    if (isPtMobile(value)) return "MOBILE";
    if (isPtLandline(value)) return "LANDLINE";
    return null;
}

/**
 * Easy to read and to dial: `+351 912 345 678` (mobile), `+351 21 234 5678`
 * (Lisbon/Porto 2-digit area codes 21/22) or `+351 234 567 890` (other
 * landlines, 3-digit area codes). Anything not Portuguese is left as it is.
 */
export function formatPtPhone(value: string | null | undefined): string {
    const n = normalizePtPhone(value);
    if (!/^\+351\d{9}$/.test(n)) return value ?? "";
    const d = n.slice(4);
    if (/^2[12]/.test(d)) return `+351 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}`;
    return `+351 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}`;
}

/** Just the 9 digits after +351, for the input box (the +351 is shown beside it). */
export function ptNationalDigits(value: string | null | undefined): string {
    const n = normalizePtPhone(value);
    return n.startsWith("+351") ? n.slice(4) : "";
}

type TApiFailure = {
    data?: { errorKey?: string; errorSources?: { path?: string; message?: string }[] } | null;
};

/**
 * The save failed because of the phone number: the message to show under the
 * phone field (a translation key for the known cases, else the API's own
 * words), or null when the failure is about something else.
 */
export function phoneServerError(result: TApiFailure | null | undefined): string | null {
    const key = result?.data?.errorKey ?? "";
    if (key.endsWith("CONTACT_NUMBER_ALREADY_IN_USE")) return "phone_err_in_use";
    if (key.endsWith("CONTACT_NUMBER_UPDATE_IN_PROGRESS")) return "phone_err_in_progress";
    const source = result?.data?.errorSources?.find((s) => /contactNumber/i.test(s?.path ?? ""));
    return source?.message || null;
}
