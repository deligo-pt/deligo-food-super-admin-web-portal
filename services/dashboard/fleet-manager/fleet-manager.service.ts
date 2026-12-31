"use server";

import { serverRequest } from "@/lib/serverFetch";
import { getAllActivityLogs } from "@/services/dashboard/activity-logs/activity-logs.service";
import { TMeta } from "@/types";
import type { IActivityLog } from "@/types/activity-logs.type";
import { TDeliveryPartner } from "@/types/delivery-partner.type";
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

/**
 * When each rider entered this fleet: the date an admin last assigned or
 * transferred them to it (from the activity logs), else the day the fleet
 * registered them. The rider record has no such date (31 Dec 2026).
 * Key: rider `userId`. A rider whose date isn't known is left out.
 */
export const getRiderStartDatesReq = async (
  fleetManagerId: string,
  riderIds: string[],
): Promise<Record<string, string>> => {
  if (!fleetManagerId || !riderIds.length) return {};

  // Several values go as a repeated parameter; the server refuses a comma list.
  const params = new URLSearchParams(riderIds.map((id) => ["userId", id]));
  params.set("fields", "userId,createdAt,registeredBy");
  params.set("limit", String(riderIds.length));
  const riders = await catchAsync<TDeliveryPartner[]>(async () => {
    return await serverRequest.get("/delivery-partners", { params });
  });
  if (!riders?.success || !riders.data?.length) return {};

  const query = new URLSearchParams(riders.data.map((rider: TDeliveryPartner) => ["entityId", rider._id as string]));
  query.append("action", "DELIVERY_PARTNER_ASSIGNED_TO_FLEET_MANAGER");
  query.append("action", "DELIVERY_PARTNER_TRANSFERRED_TO_FLEET_MANAGER");
  query.set("sortBy", "-createdAt");
  query.set("limit", "100");
  const moves = await getAllActivityLogs(query.toString());
  // Without the logs a registration date could be wrong (moved away and back).
  if (!moves.success || (moves.meta?.totalPage ?? 1) > 1) return {};

  const dates: Record<string, string> = {};
  for (const rider of riders.data) {
    // Newest first, so the first one found is the rider's last move.
    const move = moves.data?.find((log: IActivityLog) => log.entityId === rider._id);
    const registeredBy = rider.registeredBy?.id as { _id?: string } | undefined;
    if (move) {
      const to = move.metadata?.toFleetManagerId ?? move.metadata?.fleetManagerId;
      if (to === fleetManagerId) dates[rider.userId] = move.createdAt;
    } else if (registeredBy?._id === fleetManagerId) {
      dates[rider.userId] = String(rider.createdAt);
    }
  }
  return dates;
};
