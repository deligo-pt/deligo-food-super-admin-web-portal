
import CreateNewOffer from "@/components/CreateNewOffer/CreateNewOffer";
import { getAllProductCategories } from "@/services/dashboard/category/product-category.service";
import { getSingleOfferReq } from "@/services/dashboard/offer/offer.service";
import { getAllProducts } from "@/services/dashboard/product/product.service";
import { TOffer } from "@/types/offer.type";
import { queryStringFormatter } from "@/utils/formatter";
import { isPlatformFreeDelivery } from "@/utils/offer.util";

type IProps = {
  searchParams?: Promise<Record<string, string | undefined>>;
};

export default async function CreateNewOfferPage({ searchParams }: IProps) {
  // ?clone=<offer id>: start from a platform free delivery offer.
  const cloneId = (await searchParams)?.clone;
  const source = cloneId ? ((await getSingleOfferReq(cloneId)) as TOffer) : undefined;
  const cloneFrom = source && isPlatformFreeDelivery(source) ? source : undefined;

  const productsQuery = queryStringFormatter({
    limit: "30",
    page: "1",
    isDeleted: false,
    "meta.status": "ACTIVE",
  });
  const { data, meta } = await getAllProducts(productsQuery);

  const categoriesQuery = queryStringFormatter({
    limit: "50",
    isDeleted: false,
    isActive: true,
  });
  const productCategories = await getAllProductCategories(categoriesQuery);

  return (
    <CreateNewOffer
      key={cloneId ?? "new"}
      cloneFrom={cloneFrom}
      cloneFailed={!!cloneId && !cloneFrom}
      itemsResult={{ data, meta }}
      productCategories={{
        data: productCategories?.data,
        meta: productCategories?.meta,
      }}
    />
  );
}