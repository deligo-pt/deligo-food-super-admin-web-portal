export const dynamic = "force-dynamic";

import UpdateVendor from "@/components/Dashboard/Vendors/UpdateVendor/UpdateVendor";
import { getAllBusinessCategoriesReq } from "@/services/dashboard/category/business-category.service";
import { getAllCuisine } from "@/services/dashboard/category/cuisine.service";
import { getGlobalSettingsReq } from "@/services/dashboard/global-settings/global-settings.service";
import { getSingleVendorReq } from "@/services/dashboard/vendor/vendor.service";
import { TGlobalSettings } from "@/types/global-settings.type";
import { TVendor } from "@/types/user.type";

interface PageProps {params: Promise<{ id: string;}>;
  searchParams?: Promise< Record<string, string | undefined>>;
}

export default async function UpdateVendorPage({
  params,
  searchParams,
}: PageProps) {
  const [{ id }, queries] = await Promise.all([
    params,
    searchParams,
  ]);

  const resolvedQueries = queries ?? {};

  const [ vendor, businessCategoriesResponse, cuisinesResponse, settings ] = await Promise.all([
    getSingleVendorReq(id),
    getAllBusinessCategoriesReq(resolvedQueries),
    getAllCuisine(),
    getGlobalSettingsReq() as Promise<Partial<TGlobalSettings>>,
  ]);

  return (
    <UpdateVendor
      vendor={vendor as TVendor}
      businessCategories={
        businessCategoriesResponse.data
      }
      cuisines={cuisinesResponse?.data ?? []}
      defaultRadiusKm={settings?.order?.nearestVendorRadiusKm}
    />
  );
}