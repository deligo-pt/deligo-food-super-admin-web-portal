import OfferDetails from "@/components/Dashboard/Offers/ActiveCampaigns/OfferDetails";
import { getSingleOfferReq } from "@/services/dashboard/offer/offer.service";
import { getOfferVendorsByIdReq } from "@/services/dashboard/vendor/vendor.service";
import { TOffer } from "@/types/offer.type";
import { freeDeliveryVendorIds } from "@/utils/offerVendors";

export default async function OfferDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const offer: TOffer = await getSingleOfferReq(id);

  // The vendors a free delivery offer is for: the offer holds only their ids.
  const vendorIds = freeDeliveryVendorIds(offer);
  const vendors = vendorIds.length ? await getOfferVendorsByIdReq(vendorIds) : [];

  return <OfferDetails offer={offer} vendors={vendors} />;
}
