import { TOffer, TOfferVendorOption } from "@/types/offer.type";
import { TVendor } from "@/types/user.type";
import { getOfferErrorKey } from "@/utils/offer.error";

/** Branches share the business name, so they are named by their branch. */
export const toOfferVendorOption = (vendor: TVendor): TOfferVendorOption => {
  const business = vendor.businessDetails?.businessName?.trim();
  const branch = vendor.businessDetails?.branchName?.trim();
  const isBranch = (vendor.role as string) === "SUB_VENDOR";
  const name =
    isBranch && branch && business && !branch.toLowerCase().includes(business.toLowerCase())
      ? `${business} - ${branch}`
      : (isBranch && branch) || business;

  return {
    _id: vendor._id as string,
    name: name || vendor.userId || (vendor._id as string),
    userId: vendor.userId,
    city: vendor.businessLocation?.city,
    isBranch,
  };
};

/**
 * The text for `OFFER_APPLICABLE_VENDOR_INVALID`, or undefined for any other error.
 * The server lists the refused ids in its message; the chosen vendors give the names.
 */
export const refusedVendorsMessage = (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result: any,
  chosen: TOfferVendorOption[],
  t: (key: string) => string,
): string | undefined => {
  if (getOfferErrorKey(result) !== "OFFER_APPLICABLE_VENDOR_INVALID") return undefined;
  const message: string = result?.message ?? "";
  const names = chosen.filter((v) => message.includes(v._id)).map((v) => v.name);
  return names.length ? `${t("offer_err_vendors_not_approved")}: ${names.join(", ")}` : message;
};

/** Same vendors, whatever the order */
export const sameVendors = (a: string[], b: string[]): boolean =>
  a.length === b.length && a.every((id) => b.includes(id));

/** The vendor `_id`s a free delivery offer is for: the chosen ones, or the vendor it was made for. Empty = all vendors. */
export const freeDeliveryVendorIds = (offer: TOffer): string[] => {
  if (offer.offerType !== "FREE_DELIVERY") return [];
  if (offer.isGlobal) return offer.applicableVendors ?? [];
  return offer.vendorId?._id ? [offer.vendorId._id as string] : [];
};

/** "Store A +2": the first name and how many more there are. */
export const shortVendorNames = (names: string[]): string =>
  names.length > 1 ? `${names[0]} +${names.length - 1}` : (names[0] ?? "");
