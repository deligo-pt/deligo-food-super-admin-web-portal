"use server";

import { serverRequest } from "@/lib/serverFetch";
import {
  TPosCharge,
  TPosChargeStatus,
  TPosChargeType,
} from "@/types/vendor-rank.type";
import { catchAsync } from "@/utils/catchAsync";

// Postman: Deligo Server (Panel-Wise) > 01. Super Admin & Admin Panel > 11. Payments & Payouts

/** List POS Charges (all vendors) */
export const getPosChargesReq = async (
  queries: {
    page?: number;
    limit?: number;
    sortBy?: string;
    status?: TPosChargeStatus;
    chargeType?: TPosChargeType;
  } = {},
) => {
  return catchAsync<TPosCharge[]>(async () => {
    return await serverRequest.get("/pos-rental/charges", {
      params: {
        page: queries.page ?? 1,
        limit: queries.limit ?? 10,
        sortBy: queries.sortBy ?? "-weekStart",
        ...(queries.status && { status: queries.status }),
        ...(queries.chargeType && { chargeType: queries.chargeType }),
      },
    });
  });
};

/** Waive POS Charge: waives only the unpaid part. Reason 1-500 chars. */
export const waivePosChargeReq = async (chargeId: string, reason: string) => {
  return catchAsync<TPosCharge>(async () => {
    return await serverRequest.patch(`/pos-rental/charges/${chargeId}/waive`, {
      data: { reason },
    });
  });
};
