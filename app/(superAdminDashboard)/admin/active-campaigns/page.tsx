import ActiveCampaigns from "@/components/Dashboard/Offers/ActiveCampaigns/ActiveCampaigns";
import { getAllOffersReq } from "@/services/dashboard/offer/offer.service";
import { getOfferVendorNamesReq } from "@/services/dashboard/vendor/vendor.service";

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

export default async function ActiveCampaignsPage({ searchParams }: IProps) {
  const queries = (await searchParams) || {};
  const offersResult = await getAllOffersReq({
    ...queries,
    activeStatus: "ACTIVE",
    validStatus: "VALID",
  });
  const vendorNames = await getOfferVendorNamesReq(offersResult.data);

  return (
    <ActiveCampaigns
      offersResult={offersResult}
      vendorNames={vendorNames}
      title="active_campaigns"
      subtitle="list_of_all_active_offers"
    />
  );
}
