
import IncreasePrice from '@/components/Dashboard/Vendors/VendorDetails/Products/IncreasePrice';
import { getAllProductCategories } from '@/services/dashboard/category/product-category.service';
import { getAllProducts } from '@/services/dashboard/product/product.service';
import { getSingleVendorReq } from '@/services/dashboard/vendor/vendor.service';
import { TVendor } from '@/types/user.type';
import { queryStringFormatter } from '@/utils/formatter';

const IncreasePricePage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const vendorData: TVendor = await getSingleVendorReq(id);

    const businessName = vendorData?.businessDetails?.businessName || vendorData?.businessDetails?.branchName as string;

    // Percentage-discount products only (3 Dec 2026), like Update Discount. The
    // same filter is on the scroll-down load in IncreasePrice.
    const query = { "meta.status": "ACTIVE", "pricing.discountType": "PERCENTAGE", vendorId: vendorData?._id };
    const queryString = queryStringFormatter(query);
    const productsResponse = await getAllProducts(queryString);

    const productQuery = queryStringFormatter({
        vendorId: vendorData?._id as string,
        limit: "50",
    });

    const productCategries = await getAllProductCategories(productQuery);

    return (
        <div>
            <IncreasePrice
                products={productsResponse?.data ?? []}
                initialMeta={productsResponse?.meta}
                productCategries={productCategries?.data ?? []}
                vendorId={vendorData?.userId}
                vendorMongoId={vendorData?._id}
                businessName={businessName}
            />
        </div>
    );
};

export default IncreasePricePage;