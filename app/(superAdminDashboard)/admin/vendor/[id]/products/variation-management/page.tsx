import VariationManagement from "@/components/Dashboard/Vendors/VendorDetails/Products/VariationManagement/VariationManagement";
import { getAllProducts } from "@/services/dashboard/product/product.service";
import { getEveryVendorProductReq } from "@/services/dashboard/product/variation.service";
import { getSingleVendorReq } from "@/services/dashboard/vendor/vendor.service";
import { TMeta } from "@/types";
import { TProduct } from "@/types/product.type";
import { TVendor } from "@/types/user.type";
import { queryStringFormatter } from "@/utils/formatter";
import { hasVariations, summarizeVariations } from "@/utils/variationSummary";

interface IProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const VendorVariationManagementPage = async ({ params, searchParams }: IProps) => {
    const { id } = await params;
    const searchParamsObj = await searchParams;

    const vendorData: TVendor = await getSingleVendorReq(id);
    const businessName = vendorData?.businessDetails?.businessName || vendorData?.businessDetails?.branchName as string;

    const vendorMongoId = vendorData?._id;

    // `variations` is this page's own filter; the API doesn't know it. `status`
    // was the removed stock filter: an old link with it would show an empty list.
    const filters = { ...searchParamsObj };
    const variations = filters.variations;
    delete filters.variations;
    delete filters.status;
    // The admin API also returns deleted products. Set here, so a link can't undo it.
    filters.isDeleted = "false";

    const loadList = async (): Promise<{ data: TProduct[]; meta?: TMeta }> => {
        if (variations === "with") {
            // Filtered here, over the whole catalogue: one page, nothing left to scroll to.
            const result = await getEveryVendorProductReq(vendorMongoId, { ...filters, lang: undefined });
            if (!result.success) return { data: [] };
            const data = ((result.data || []) as TProduct[]).filter(hasVariations);
            return { data, meta: { page: 1, limit: data.length, total: data.length, totalPage: 1 } };
        }

        const productsQuery = queryStringFormatter({
            vendorId: vendorMongoId,
            limit: "30",
            page: "1",
            ...filters
        });
        const { data, meta } = await getAllProducts(productsQuery);
        return { data, meta: meta! };
    };

    const [productsData, everyProduct] = await Promise.all([
        loadList(),
        getEveryVendorProductReq(vendorMongoId, { fields: "variations", isDeleted: "false" }),
    ]);

    const summary = everyProduct.success
        ? summarizeVariations((everyProduct.data || []) as TProduct[])
        : null;

    return (
        <div>
            <VariationManagement
                productsData={productsData}
                summary={summary}
                businessTypeSlug={vendorData?.businessDetails?.businessTypeSlug as string}
                vendorMongoId={vendorMongoId}
                vendorId={id}
                businessName={businessName}
            />
        </div>
    );
};

export default VendorVariationManagementPage;