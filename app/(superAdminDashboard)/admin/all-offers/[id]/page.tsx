import OfferDetails from "@/components/Dashboard/Offers/ActiveCampaigns/OfferDetails";
import { getSingleOfferReq } from "@/services/dashboard/offer/offer.service";
import { getOfferVendorsByIdReq } from "@/services/dashboard/vendor/vendor.service";
import { TOffer } from "@/types/offer.type";

export default async function OfferDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const offer: TOffer = await getSingleOfferReq(id);

  // A free delivery offer limited to chosen vendors: the offer holds only their ids.
  const vendorIds = offer.applicableVendors ?? [];
  const vendors = vendorIds.length ? await getOfferVendorsByIdReq(vendorIds) : [];

  return <OfferDetails offer={offer} vendors={vendors} />;
}
