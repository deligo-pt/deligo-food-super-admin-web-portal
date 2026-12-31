"use server";

import { USER_ROLE } from "@/consts/user.const";
import { serverFetch } from "@/lib/fetchHelper";
import { serverRequest } from "@/lib/serverFetch";
import { TMeta } from "@/types";
import { TOffer, TOfferVendorOption } from "@/types/offer.type";
import { TVendor } from "@/types/user.type";
import { catchAsync } from "@/utils/catchAsync";
import { freeDeliveryVendorIds, toOfferVendorOption } from "@/utils/offerVendors";
import { revalidatePath, revalidateTag } from "next/cache";

export const getAllVendorsReq = async (
  queries: Record<string, string | undefined>,
  role?: string
): Promise<{ data: TVendor[]; meta?: TMeta }> => {
  const limit = Number(queries?.limit || 10);
  const page = Number(queries.page || 1);
  const searchTerm = queries.searchTerm || "";
  const sortBy = queries.sortBy || "-createdAt";
  const status = queries.status || "";
  const businessType = queries.businessType || "";

  const params = {
    limit,
    page,
    sortBy,
    ...(searchTerm ? { searchTerm: searchTerm } : {}),
    ...(status ? { status: status } : {}),
    ...(businessType ? { businessType: businessType } : {}),
    isDeleted: false,
    role: role ? role : USER_ROLE.VENDOR,
  };

  const result = await catchAsync<TVendor[]>(async () => {
    return await serverRequest.get("/vendors", {
      params,
    });
  });

  if (result?.success)
    return {
      data: result.data,
      meta: result.meta,
    };

  return {
    data: [],
  };
};

/**
 * One page of approved vendors and branches for the offer forms' vendor list.
 * Only the shown fields are returned: the full rows also hold bank details.
 */
export const searchApprovedVendorsReq = async (
  searchTerm: string,
  page: number,
): Promise<{ success: boolean; data: TOfferVendorOption[]; hasMore: boolean }> => {
  const result = await catchAsync<TVendor[]>(async () => {
    return await serverRequest.get("/vendors", {
      params: {
        limit: 20,
        page,
        sortBy: "-createdAt",
        status: "APPROVED",
        isDeleted: false,
        ...(searchTerm ? { searchTerm } : {}),
      },
    });
  });

  if (!result?.success || !Array.isArray(result.data)) {
    return { success: false, data: [], hasMore: false };
  }

  return {
    success: true,
    data: result.data.map(toOfferVendorOption),
    hasMore: page < Number(result.meta?.totalPage ?? 1),
  };
};

/**
 * Names for the vendor `_id`s an offer holds (the offer returns ids only).
 * Keeps the order given; one that can't be read is shown by its id.
 */
export const getOfferVendorsByIdReq = async (ids: string[]): Promise<TOfferVendorOption[]> => {
  const found = new Map<string, TOfferVendorOption>();
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));

  await Promise.all(
    chunks.map(async (chunk) => {
      // Several ids go as a repeated `_id`; the server refuses a comma list.
      const params = new URLSearchParams(chunk.map((id) => ["_id", id]));
      params.set("limit", String(chunk.length));
      const result = await catchAsync<TVendor[]>(async () => {
        return await serverRequest.get("/vendors", { params });
      });
      if (!result?.success || !Array.isArray(result.data)) return;
      result.data.forEach((v) => found.set(v._id as string, toOfferVendorOption(v)));
    }),
  );

  return ids.map((id) => found.get(id) ?? { _id: id, name: id });
};

/** Store names for the free delivery offers of one list page, read once for the whole page. Key: vendor `_id`. */
export const getOfferVendorNamesReq = async (offers: TOffer[]): Promise<Record<string, string>> => {
  const ids = [...new Set((offers ?? []).flatMap(freeDeliveryVendorIds))];
  if (!ids.length) return {};
  const vendors = await getOfferVendorsByIdReq(ids);
  // One that can't be read comes back with its id as the name: left out.
  return Object.fromEntries(vendors.filter((v) => v.name !== v._id).map((v) => [v._id, v.name]));
};

export const getSingleVendorReq = async (id: string) => {
  const result = await catchAsync<TVendor>(async () => {
    return await serverRequest.get(`/vendors/${id}`);
  });

  if (result?.success) return result.data;

  return {};
};

export const getAllVendors = async (query?: string,) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(
      `/vendors${query ? `?${query}` : ""}`,
    );

    return await response.json();
  });

  return result;
};

export const getAllBranches = async (id: string, query?: string,) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.get(
      `/vendors/${id}/branches${query ? `?${query}` : ""}`,
    );

    return await response.json();
  });

  return result;
};

export type TAvailabilityOverridePayload = {
  status: "PAUSED" | "SUSPENDED";
  until: string; // ISO string – must be future & ≤ 24h
  reason: string; // 3–200 chars
};

export const setVendorAvailabilityOverrideReq = async (data: TAvailabilityOverridePayload, vendorId: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.put(`/vendors/${vendorId}/availability`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
    return await res.json();
  });

  if (result.success) {
    revalidatePath(`/admin/vendor/${vendorId}`);
    revalidatePath(`/admin/all-vendors`);
  };

  return result;
};

export const clearVendorAvailabilityOverrideReq = async (vendorId: string) => {
  const result = await catchAsync(async () => {
    const res = await serverFetch.delete(`/vendors/${vendorId}/availability`);
    return await res.json();
  });

  if (result?.success) {
    revalidatePath(`/admin/vendor/${vendorId}`);
    revalidatePath(`/admin/all-vendors`);
  }

  return result;
};

// product.service.ts
export const copyProductsToSubVendors = async (payload: {
  sourceVendorId: string;
  productIds?: string[];
  targetSubVendorIds?: string[];
  copyAllProducts?: boolean;
  copyToAllTargetSubVendors?: boolean;
}) => {
  const result = await catchAsync(async () => {
    const response = await serverFetch.post(
      `/products/copy-to-sub-vendors`, {
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
    );
    return await response.json();
  });

  if (result.success) {
    revalidateTag("products", {});
    revalidatePath("/admin/vendor/branch/all");
  };

  return result;
};