/**
 * Unverified customer cleanup (temporary, admin only). Postman:
 * Unverified Customer Cleanup (temporary). Remove this file with the module.
 */
export type TUnverifiedCustomer = {
  _id: string;
  userId: string;
  authUserId?: string;
  name?: { firstName?: string; lastName?: string };
  email?: string;
  contactNumber?: string;
  status?: string;
  isEmailVerified?: boolean;
  isContactNumberVerified?: boolean;
  createdAt: string;
  hasOrders: boolean;
  referralCount: number;
};

export type TUnverifiedDeleteResult = {
  requestedCount: number;
  deletedCount: number;
  skippedIds: { customerId: string; reason: string }[];
};
