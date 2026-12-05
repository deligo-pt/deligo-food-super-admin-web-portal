
import IncreasePrice from '@/components/Dashboard/Vendors/VendorDetails/Products/IncreasePrice';
import { getAllProductCategories } from '@/services/dashboard/category/product-category.service';
import { getEveryProduct } from '@/services/dashboard/product/product.service';
import { getSingleVendorReq } from '@/services/dashboard/vendor/vendor.service';
import { TVendor } from '@/types/user.type';
import { queryStringFormatter } from '@/utils/formatter';

const IncreasePricePage = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;

    const vendorData: TVendor = await getSingleVendorReq(id);

    const businessName = vendorData?.businessDetails?.businessName || vendorData?.businessDetails?.branchName as string;

    // Every percentage-discount product of this vendor, active and inactive,
    // all pages at once (5 Dec 2026). It used to load 10 at a time on scroll,
    // so a category showed only the part loaded so far. Like the vendor panel.
    const productsResponse = vendorData?._id
        ? await getEveryProduct({
              vendorId: vendorData._id,
              "pricing.discountType": "PERCENTAGE",
              isDeleted: "false",
          })
        : { data: [] };

    const productQuery = queryStringFormatter({
        vendorId: vendorData?._id as string,
        limit: "200",
    });

    const productCategries = await getAllProductCategories(productQuery);

    return (
        <div>
            <IncreasePrice
                products={productsResponse?.data ?? []}
                productCategries={productCategries?.data ?? []}
                vendorId={vendorData?.userId}
                vendorMongoId={vendorData?._id}
                businessName={businessName}
            />
        </div>
    );
};

export default IncreasePricePage;