"use server";

import { serverRequest } from "@/lib/serverFetch";
import {
  TAssignRankResult,
  TVendorRank,
  TVendorRankCreatePayload,
  TVendorRankUpdatePayload,
  TVendorRankUpdateResult,
} from "@/types/vendor-rank.type";
import { catchAsync } from "@/utils/catchAsync";

// Postman: Deligo Server (Panel-Wise) > 01. Super Admin & Admin Panel > 16. Vendor Ranks

/** List Vendor Ranks / List Active Vendor Ranks */
export const getVendorRanksReq = async (
  queries: { page?: number; limit?: number; isActive?: boolean } = {},
) => {
  return catchAsync<TVendorRank[]>(async () => {
    return await serverRequest.get("/vendor-ranks", {
      params: {
        page: queries.page ?? 1,
        limit: queries.limit ?? 100,
        ...(queries.isActive !== undefined && { isActive: queries.isActive }),
      },
    });
  });
};

/** Get Vendor Rank */
export const getVendorRankReq = async (rankId: string) => {
  return catchAsync<TVendorRank>(async () => {
    return await serverRequest.get(`/vendor-ranks/${rankId}`);
  });
};

/** Create Vendor Rank */
export const createVendorRankReq = async (data: TVendorRankCreatePayload) => {
  return catchAsync<TVendorRank>(async () => {
    return await serverRequest.post("/vendor-ranks", { data });
  });
};

/** Update Vendor Rank. Changing terms re-issues agreements (see `reissue`). */
export const updateVendorRankReq = async (
  rankId: string,
  data: TVendorRankUpdatePayload,
) => {
  return catchAsync<TVendorRankUpdateResult>(async () => {
    return await serverRequest.patch(`/vendor-ranks/${rankId}`, { data });
  });
};

/** Delete Vendor Rank (soft delete) */
export const deleteVendorRankReq = async (rankId: string) => {
  return catchAsync<null>(async () => {
    return await serverRequest.delete(`/vendor-ranks/${rankId}`);
  });
};

/** Assign Vendor Rank. `vendorUserId` is the vendor or branch userId. */
export const assignVendorRankReq = async (
  vendorUserId: string,
  rankId: string,
) => {
  return catchAsync<TAssignRankResult>(async () => {
    return await serverRequest.patch(`/vendors/${vendorUserId}/rank`, {
      data: { rankId },
    });
  });
};
