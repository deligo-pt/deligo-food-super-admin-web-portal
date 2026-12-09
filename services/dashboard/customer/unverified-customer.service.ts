"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TUnverifiedCustomer, TUnverifiedDeleteResult } from "@/types/unverifiedCustomer.type";
import { catchAsync } from "@/utils/catchAsync";

/**
 * Unverified customer cleanup (temporary). Postman:
 * Unverified Customer Cleanup (temporary) > List unverified customers.
 * The page's `searchTerm` (shared search box) is the API's `search`.
 */
export const getUnverifiedCustomersReq = async (queries: Record<string, string | undefined>) => {
  const params: Record<string, string | number> = {
    page: Number(queries.page || 1),
    limit: Number(queries.limit || 10),
  };
  if (queries.searchTerm) params.search = queries.searchTerm;
  for (const key of ["dateFrom", "dateTo", "olderThanHours", "hasReferral"] as const) {
    if (queries[key]) params[key] = queries[key] as string;
  }

  const result = await catchAsync<TUnverifiedCustomer[]>(async () => {
    return await serverRequest.get("/admin/unverified-customers", { params });
  });

  if (result?.success) return { data: result.data ?? [], meta: result.meta };
  return { data: [], error: result?.message || "failed" };
};

/**
 * Postman: Unverified Customer Cleanup (temporary) > Delete selected unverified customers.
 * `customerIds` are the list's `_id`s (1–200). Verified customers and those
 * with orders are skipped by the server and come back in `skippedIds`.
 */
export const deleteUnverifiedCustomersReq = async (customerIds: string[]) => {
  return catchAsync<TUnverifiedDeleteResult>(async () => {
    return await serverRequest.delete("/admin/unverified-customers", { data: { customerIds } });
  });
};

/**
 * Every customer matching the current filters, across all pages (for
 * "Select all"). Same list call, 200 a page (the API's maximum).
 */
export const getAllUnverifiedCustomersReq = async (queries: Record<string, string | undefined>) => {
  const all: TUnverifiedCustomer[] = [];
  for (let page = 1; page <= 100; page++) {
    const res = await getUnverifiedCustomersReq({ ...queries, page: String(page), limit: "200" });
    if ("error" in res && res.error) return { success: false as const, data: all, message: res.error };
    all.push(...res.data);
    if (!res.meta || page >= res.meta.totalPage) break;
  }
  return { success: true as const, data: all };
};
