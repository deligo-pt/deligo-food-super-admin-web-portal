"use server";

import { serverFetch } from "@/lib/fetchHelper";
import { serverRequest } from "@/lib/serverFetch";
import { TAddonGroup } from "@/types/add-ons.type";
import { TProduct } from "@/types/product.type";
import { catchAsync } from "@/utils/catchAsync";
import { revalidatePath, revalidateTag } from "next/cache";

export const deleteProductReq = async (id: string) => {
  return catchAsync<null>(async () => {
    return await serverRequest.delete(`/products/soft-delete/${id}`);
  });
};

export const getSingleProductReq = async (id: string) => {
  const result = await catchAsync<TProduct>(async () => {
    return await serverRequest.get(`/products/${id}`);
  });

  if (result?.success) return result.data;

  return {};
};

export const getAllProductsReq = async (
  queries: Record<string, string | undefined>,
) => {
  const limit = Number(queries?.limit || 10);
  const page = Number(queries.page || 1);
  const searchTerm = queries.searchTerm || "";
  const sortBy = queries.sortBy || "-createdAt";
  const status = queries.status || "";

  const params = {
    limit,
    page,
    sortBy,
    ...(searchTerm ? { searchTerm: searchTerm } : {}),
    ...(status ? { "meta.status": status } : {}),
    // ...(status ? { "stock.availabilityStatus": status } : {}),
  };

  const result = await catchAsync<TProduct[]>(async () => {
    return await serverRequest.get("/products", {
      params,
    });
  });

  return result;

  // if (result?.success)
  //   return {
  //     data: result.data,
  //     meta: result.meta,
  //   };

  // return {
  //   data: [],
  // };
};

export const deleteProductImage = async (productId: string, payload: { images: string[] }) => {
  return catchAsync<null>(async () => {
    return await serverRequest.delete(`/products/${productId}/images`, {
      data: payload
    });
  });
};

export const createProduct = async (data: Record<string, unknown>) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.post(`/products/admin/create-product`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("products", {});
  };


  return result;
};

export const getAllProducts = async (queryString?: string) => {
  const url = `/products${queryString ? `?${queryString}` : ""}`;

  const result = await catchAsync(async () => {
    const res = await serverFetch.get(url, {
      next: {
        tags: ["products"],
      },
    });
    return await res.json();
  });

  return result;
};

/**
 * Every product that matches `query`, read 100 at a time over all pages
 * (5 Dec 2026). For Increase Prices / Update Discounts, which used to load 10
 * at a time on scroll: each category showed only what had loaded so far, and
 * ticking a category selected only those. A failed later page keeps what was
 * read, like the vendor panel's `getEveryProduct`.
 */
export const getEveryProduct = async (query: Record<string, string> = {}) => {
  const PAGE_SIZE = 100;
  const products: TProduct[] = [];

  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ ...query, limit: String(PAGE_SIZE), page: String(page) });
    const result = await getAllProducts(params.toString());

    if (!result?.success) return { success: page > 1, data: products };
    products.push(...(((result.data as TProduct[] | null) ?? [])));

    const totalPage = Number(result.meta?.totalPage) || 1;
    if (page >= totalPage) return { success: true, data: products };
  }
};

export const updateProduct = async (productId: string, data: Partial<TProduct>) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.patch(`/products/${productId}`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("products", {});
    revalidatePath(`/admin/vendor/${data?.vendorId}/manage-products`);
  };


  return result;
};

export const updateProductPriceStock = async (productId: string, newPrice: number) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.patch(`/products/update-inventory-and-pricing/${productId}`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ newPrice }),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("products", {});
  };


  return result;
};

export const applyIncreaseDecrease = async (
  payload: {
    type: "INCREASE" | "DECREASE",
    percentage: number,
    productIds: string[],
  },
) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.patch(`/products/adjust-price`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    return await response.json();
  });

  if (result.success) {
    revalidateTag("products", {});
    revalidatePath('/admin/')
  }

  return result;
};


export const deleteProduct = async (id: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.delete(`/products/soft-delete/${id}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("products", {});
  }

  return result;
};

export const permanentDeleteProduct = async (id: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.delete(`/products/permanent-delete/${id}`, {
      headers: {
        "Content-Type": "application/json",
      },
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("products", {});
  }

  return result;
};

/**
 * add ons related apis
 */
// get all addon groups
export const getAllAddOnsGroup = async (queryString?: string) => {
  const url = `/add-ons${queryString ? `?${queryString}` : ""}`;

  const result = await catchAsync(async () => {
    const res = await serverFetch.get(url, {
      next: {
        tags: ["addons"],
      },
    });
    return await res.json();
  });

  return result;
};

// create addon groups
export const createAdminAddonGroupReq = async (data: Partial<TAddonGroup>) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.post(`/add-ons/admin/create-group`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    revalidatePath(`/admin/vendor/${data?.vendorId}`);
  };


  return result;
};

export const updateAddOnsGroup = async (id: string, data: Partial<TAddonGroup>) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.patch(`/add-ons/${id}`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    revalidatePath(`/admin/vendor/${data?.vendorId}`);
  };


  return result;
};

/**
 * Save the order of a group's options (backend 5 Dec 2026). Every option's
 * sku, inactive ones too, each once — else 400 ADDON_OPTION_ORDER_INVALID;
 * 409 ADDON_GROUP_CHANGED when the group changed meanwhile.
 */
export const reorderAddonOptionsReq = async (addonGroupId: string, optionSkus: string[], vendorId?: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.patch(`/add-ons/${addonGroupId}/reorder-options`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ optionSkus }),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    if (vendorId) revalidatePath(`/admin/vendor/${vendorId}`);
  }

  return result;
};

// Turn one add-on option on or off (the API needs the new state, 25 Nov 2026)
export const toggleAddOnOptionStatus = async (addonGroupId: string, data: { optionSku: string; isActive: boolean }, vendorId?: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.patch(`/add-ons/${addonGroupId}/toggle-option-status`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    if (vendorId) {
      revalidatePath(`/admin/vendor/${vendorId}`);
    }
  }

  return result;
};

// Soft delete a whole add-on group: it leaves the lists but stays for old orders
export const deleteAddOnsGroup = async (addonGroupId: string, vendorId?: string) => {
  const result = await catchAsync<null>(async () => {
    const res = await serverFetch.delete(`/add-ons/${addonGroupId}/soft-delete`);
    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    if (vendorId) {
      revalidatePath(`/admin/vendor/${vendorId}`);
    }
  }

  return result;
};

// Delete add-on option API
export const deleteAddOnOption = async (addonGroupId: string, data: { optionSku: string }, vendorId?: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.delete(`/add-ons/${addonGroupId}/delete-option`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    return await res.json();
  });

  if (result.success) {
    revalidateTag("addons", {});
    if (vendorId) {
      revalidatePath(`/admin/vendor/${vendorId}`);
    }
  }

  return result;
};
/**
 * One vendor's products in one category (first page), for the Food | Drinks
 * guess on Add Product (sheet row 75). Null when they can't be read.
 */
export const getVendorCategoryProductsReq = async (
  vendorMongoId: string,
  categoryId: string,
): Promise<TProduct[] | null> => {
  const result = await catchAsync<TProduct[]>(async () =>
    serverRequest.get("/products", { params: { vendorId: vendorMongoId, category: categoryId, limit: 50, page: 1 } }),
  );
  return result?.success && Array.isArray(result.data) ? result.data : null;
};

/**
 * One add-on group, for the customer-style preview on Manage Products → View
 * (3 Dec 2026). Products carry only the group ids.
 */
export const getAddonGroupReq = async (id: string) => {
  return catchAsync<TAddonGroup>(async () => {
    return await serverRequest.get(`/add-ons/${id}`);
  });
};
