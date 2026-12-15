import VendorRanks from "@/components/Dashboard/VendorRanks/VendorRanks";
import { getVendorRanksReq } from "@/services/dashboard/vendor-rank/vendor-rank.service";

// Ranks are few, so one page of 100 covers them all.
const VendorRanksPage = async () => {
  const result = await getVendorRanksReq({ page: 1, limit: 100 });

  return (
    <VendorRanks
      ranks={result?.success ? result.data : []}
      loadError={result?.success ? undefined : result?.message}
    />
  );
};

export default VendorRanksPage;
