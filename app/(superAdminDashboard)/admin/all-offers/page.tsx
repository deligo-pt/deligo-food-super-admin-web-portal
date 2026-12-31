import ActiveCampaigns from "@/components/Dashboard/Offers/ActiveCampaigns/ActiveCampaigns";
import { getAllOffersReq } from "@/services/dashboard/offer/offer.service";
import { getOfferVendorNamesReq } from "@/services/dashboard/vendor/vendor.service";

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

export default async function AllOffersPage({ searchParams }: IProps) {
  const queries = (await searchParams) || {};
  const offersResult = await getAllOffersReq(queries);
  const vendorNames = await getOfferVendorNamesReq(offersResult.data);

  return (
    <ActiveCampaigns
      offersResult={offersResult}
      vendorNames={vendorNames}
      showFilters={true}
      title="all_offers"
      subtitle="manage_all_offers_here"
    />
  );
}
