/**
 * PT mobile + landline rules (plan.md Phases 1 + 4, 29 Nov 2026).
 *
 *   pnpm verify:pt-phone
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { normalizePtPhone, isPtMobile, isPtLandline, isAllowedVendorPhone, phoneKind, formatPtPhone, ptNationalDigits, phoneServerError } =
  await import(join(root, "utils/ptPhone.ts"));

let passed = 0, failed = 0;
const check = (name, actual, expected) => {
  if (JSON.stringify(actual) === JSON.stringify(expected)) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}  → got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
};

check("9 digits get +351", normalizePtPhone("212 345 678"), "+351212345678");
check("00351 becomes +351", normalizePtPhone("00351 912 345 678"), "+351912345678");
check("351 + 9 digits becomes +351", normalizePtPhone("351912345678"), "+351912345678");
check("+351 with spaces and dashes", normalizePtPhone("+351 91-234 5678"), "+351912345678");
check("empty stays empty", normalizePtPhone("  "), "");
for (const p of ["91", "92", "93", "96"]) check(`mobile ${p}`, phoneKind(`+351${p}1234567`), "MOBILE");
for (const p of ["94", "95", "97", "98", "90"]) check(`not a mobile ${p}`, phoneKind(`+351${p}1234567`), null);
for (let a = 21; a <= 29; a++) check(`landline ${a}`, phoneKind(`+351${a}1234567`), "LANDLINE");
check("20 is not a landline", isPtLandline("+351201234567"), false);
check("too short", isAllowedVendorPhone("+35121234567"), false);
check("too long", isAllowedVendorPhone("+3512123456789"), false);
check("foreign number refused", isAllowedVendorPhone("+8801727757242"), false);
check("Spanish number refused", isAllowedVendorPhone("+34912345678"), false);
check("mobile is not a landline", isPtLandline("+351912345678") || !isPtMobile("+351912345678"), false);
check("format mobile", formatPtPhone("+351912345678"), "+351 912 345 678");
check("format Lisbon landline", formatPtPhone("+351212345678"), "+351 21 234 5678");
check("format Porto landline", formatPtPhone("+351221234567"), "+351 22 123 4567");
check("format other landline", formatPtPhone("+351234567890"), "+351 234 567 890");
check("format foreign left as is", formatPtPhone("+8801727757242"), "+8801727757242");
check("national digits", ptNationalDigits("+351 21 234 5678"), "212345678");

check("server error: in use", phoneServerError({ data: { errorKey: "VENDOR_CONTACT_NUMBER_ALREADY_IN_USE" } }), "phone_err_in_use");
check("server error: in progress", phoneServerError({ data: { errorKey: "FLEET_MANAGER_CONTACT_NUMBER_UPDATE_IN_PROGRESS" } }), "phone_err_in_progress");
check("server error: bad format", phoneServerError({ data: { errorSources: [{ path: "contactNumber", message: "Please provide a valid mobile or landline number" }] } }), "Please provide a valid mobile or landline number");
check("server error: not about the phone", phoneServerError({ data: { errorKey: "OTHER", errorSources: [{ path: "NIF", message: "x" }] } }), null);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
