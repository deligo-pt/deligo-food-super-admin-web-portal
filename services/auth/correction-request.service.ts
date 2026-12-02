"use server";

import { serverRequest } from "@/lib/serverFetch";
import { catchAsync } from "@/utils/catchAsync";

/**
 * Opens chosen fields/documents of a locked (SUBMITTED/APPROVED) vendor or
 * fleet manager for editing. The account holder edits them and then confirms,
 * which locks the profile again. One open request per user at a time.
 *
 * Postman: Deligo Server > Corrections Request > 1. Admin - Raise Correction Request
 */
export const requestCorrectionsReq = async (
  userId: string,
  data: { fields?: string[]; docTitles?: string[]; remarks?: string },
) => {
  return catchAsync<null>(async () => {
    return await serverRequest.patch(`/auth/${userId}/request-corrections`, {
      data,
    });
  });
};
