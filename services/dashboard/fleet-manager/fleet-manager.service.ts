"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TMeta } from "@/types";
import { TAgent } from "@/types/user.type";
import { catchAsync } from "@/utils/catchAsync";

export const getAllFleetManagersReq = async (
  queries: Record<string, string | number | undefined>,
): Promise<{ data: TAgent[]; meta?: TMeta }> => {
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
    ...(status ? { status: status } : {}),
    // ...(city ? { city: city } : {}),
    isDeleted: false,
  };

  const result = await catchAsync<TAgent[]>(async () => {
    return await serverRequest.get("/fleet-managers", {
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

/** `page` and `limit` are for the fleet manager's riders, which come with it. */
export const getSingleFleetManagerReq = async (
  id: string,
  queries: Record<string, string | undefined> = {},
) => {
  const params = {
    limit: Number(queries.limit) || 10,
    page: Number(queries.page) || 1,
  };

  const result = await catchAsync<TAgent>(async () => {
    return await serverRequest.get(`/fleet-managers/${id}`, { params });
  });

  return result;
};
