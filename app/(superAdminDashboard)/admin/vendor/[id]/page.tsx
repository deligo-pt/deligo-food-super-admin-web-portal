import VendorDetails from "@/components/Dashboard/Vendors/VendorDetails/VendorDetails";
import { getAllBranches, getSingleVendorReq } from "@/services/dashboard/vendor/vendor.service";
import { getProfileReq } from "@/services/dashboard/profile/profile.service";
import { TMeta } from "@/types";
import { TVendor } from "@/types/user.type";

export default async function VendorDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const vendorData: TVendor = await getSingleVendorReq(id);
  const branchesResult = await getAllBranches(id);
  // Who may verify a landline: SUPER_ADMIN or CAN_MANAGE_VENDORS (the API checks it too).
  const admin = await getProfileReq();
  const canVerifyPhone =
    admin?.role === "SUPER_ADMIN" || Boolean(admin?.permissions?.includes("CAN_MANAGE_VENDORS"));

  return <VendorDetails
    vendor={vendorData}
    branchesResult={branchesResult as { data: TVendor[], meta: TMeta }}
    canVerifyPhone={canVerifyPhone}
  />;
}
