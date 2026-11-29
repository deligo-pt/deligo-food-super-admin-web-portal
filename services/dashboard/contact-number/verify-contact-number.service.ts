"use server";

import { serverRequest } from "@/lib/serverFetch";
import { catchAsync } from "@/utils/catchAsync";
import { revalidatePath } from "next/cache";

export type TContactOwner = "vendor" | "fleetManager";

/**
 * Verify a vendor's or fleet manager's PT landline after calling it (plan.md
 * Phase 5, backend 29 Nov 2026). Landlines can't get SMS codes, so an admin
 * confirms them by phone.
 *
 * `contactNumber` must be the number the admin saw on screen and called; the
 * API compares it with the saved one and answers *_CONTACT_NUMBER_CHANGED or
 * *_MISMATCH when it differs. Don't fetch it again before sending.
 *
 * Allowed for SUPER_ADMIN, or an admin with CAN_MANAGE_VENDORS (vendors) /
 * CAN_MANAGE_FLEET (fleet managers). Success: `{ userId, contactNumber,
 * isContactNumberVerified: true }`.
 */
export const verifyContactNumberReq = async (owner: TContactOwner, userId: string, contactNumber: string) => {
  const base = owner === "vendor" ? "vendors" : "fleet-managers";
  const result = await catchAsync<{ userId: string; contactNumber: string; isContactNumberVerified: boolean }>(
    async () =>
      await serverRequest.patch(`/${base}/${userId}/verify-contact-number`, {
        data: { contactNumber },
      }),
  );
  if (result?.success) {
    revalidatePath(owner === "vendor" ? `/admin/vendor/${userId}` : `/admin/agent/${userId}`);
  }
  return result;
};
