import UpdateDiscount from '@/components/Dashboard/Vendors/VendorDetails/Products/UpdateDiscount';
import { getAllProductCategories } from '@/services/dashboard/category/product-category.service';
import { getAllProducts } from '@/services/dashboard/product/product.service';
import { getSingleVendorReq } from '@/services/dashboard/vendor/vendor.service';
import { TVendor } from '@/types/user.type';
import { queryStringFormatter } from '@/utils/formatter';


const UpdateDiscountPage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const vendorData: TVendor = await getSingleVendorReq(id);

    const businessName = vendorData?.businessDetails?.businessName || vendorData?.businessDetails?.branchName as string;

    // Percentage discounts only: this page can't set a flat one. The same filter
    // is on the scroll-down load in UpdateDiscount.
    const query = { "meta.status": "ACTIVE", "pricing.discountType": "PERCENTAGE", vendorId: vendorData?._id };
    const queryString = queryStringFormatter(query);
    const productsResponse = await getAllProducts(queryString);

    const productQuery = queryStringFormatter({
        vendorId: vendorData?._id as string,
        limit: "50",
    })

    const productCategries = await getAllProductCategories(productQuery);

    return (
        <div>
            <UpdateDiscount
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

export default UpdateDiscountPage;