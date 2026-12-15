import VendorDetails from "@/components/Dashboard/Vendors/VendorDetails/VendorDetails";
import { getAllBranches, getSingleVendorReq } from "@/services/dashboard/vendor/vendor.service";
import { getProfileReq } from "@/services/dashboard/profile/profile.service";
import { getVendorRanksReq } from "@/services/dashboard/vendor-rank/vendor-rank.service";
import { TMeta } from "@/types";
import { TVendor } from "@/types/user.type";

export default async function VendorDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [vendorData, branchesResult, ranksResult] = await Promise.all([
    getSingleVendorReq(id) as Promise<TVendor>,
    getAllBranches(id),
    // All ranks (inactive too) so the assigned one always resolves.
    getVendorRanksReq({ page: 1, limit: 100 }),
  ]);
  // Who may verify a landline: SUPER_ADMIN or CAN_MANAGE_VENDORS (the API checks it too).
  const admin = await getProfileReq();
  const canVerifyPhone =
    admin?.role === "SUPER_ADMIN" || Boolean(admin?.permissions?.includes("CAN_MANAGE_VENDORS"));

  return <VendorDetails
    vendor={vendorData}
    branchesResult={branchesResult as { data: TVendor[], meta: TMeta }}
    canVerifyPhone={canVerifyPhone}
    ranks={ranksResult?.success ? ranksResult.data : []}
  />;
}
