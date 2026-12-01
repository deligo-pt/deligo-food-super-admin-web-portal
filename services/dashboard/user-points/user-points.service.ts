"use server";

import { serverFetch } from "@/lib/fetchHelper";
import type { TLoyaltyPoint } from "@/types/loyalty-point.type";
import type { IRewardClaim } from "@/types/reward-claim.type";
import type { IReferralPerson, IUserPointsResult, TPointsRole } from "@/types/user-points.type";
import { catchAsync } from "@/utils/catchAsync";
import { isRedirectError } from "next/dist/client/components/redirect-error";

const ID = /^[0-9a-f]{24}$/i;
const LIMIT = 100;
const MAX_PAGES = 10;
const LISTS: Record<TPointsRole, string> = {
  Customer: "/customers",
  Vendor: "/vendors",
  DeliveryPartner: "/delivery-partners",
};
const ROLES = Object.keys(LISTS) as TPointsRole[];

interface IApiUser {
  _id: string;
  userId: string;
  name?: { firstName?: string; lastName?: string };
  businessDetails?: { businessName?: string; branchName?: string };
  referredBy?: string | { _id?: string } | null;
  status?: string;
  createdAt?: string;
}

const load = async <T>(path: string, query: Record<string, string | number>) => {
  const params = new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
  const result = await catchAsync<T[]>(async () =>
    (await serverFetch.get(`${path}?${params}`, { cache: "no-store" })).json());
  const body = result.data as T[] | { data?: T[] } | null;
  const data = Array.isArray(body) ? body : body && "data" in body ? body.data : null;
  if (!result.success || !Array.isArray(data)) throw new Error(result.message || "Could not be loaded");
  return { data, total: result.meta?.total ?? data.length, pages: result.meta?.totalPage ?? 1 };
};

/** Every page. Stops on one with nothing new: `/points/all-points` sends all its rows whatever the page. */
const loadAll = async <T extends { _id: string }>(path: string) => {
  const rows = new Map<string, T>();
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await load<T>(path, { limit: LIMIT, page });
    const before = rows.size;
    result.data.forEach((row) => rows.set(row._id, row));
    if (rows.size >= result.total || page >= result.pages || rows.size === before) return [...rows.values()];
  }
  throw new Error("Too many rows to read");
};

const toPerson = (user: IApiUser, role: TPointsRole): IReferralPerson => ({
  _id: user._id,
  userId: user.userId,
  name:
    (role === "Vendor" && (user.businessDetails?.businessName || user.businessDetails?.branchName)) ||
    [user.name?.firstName, user.name?.lastName].map((part) => part?.trim()).filter(Boolean).join(" "),
  role,
  status: user.status,
  createdAt: user.createdAt,
});

const loadBalance = async (profileId: string) => {
  const rows = await loadAll<TLoyaltyPoint>("/points/all-points");
  const row = rows.find(({ userId }) => {
    const id = userId?.id as { _id?: string } | string | null | undefined;
    return (typeof id === "string" ? id : id?._id) === profileId;
  });
  return {
    row: row
      ? {
          currentPoints: row.currentPoints,
          totalEarned: row.totalEarned,
          totalSpent: row.totalSpent,
          expiryDate: row.expiryDate,
          updatedAt: row.updatedAt,
        }
      : null,
  };
};

const loadReferrer = async (id: string | null, role: TPointsRole) => {
  if (!id) return { person: null };
  for (const item of [role, ...ROLES.filter((other) => other !== role)]) {
    const { data } = await load<IApiUser>(LISTS[item], { _id: id, limit: 1 });
    // The filter is the API's: only an exact match counts.
    const user = data.find((found) => found._id === id);
    if (user) return { person: toPerson(user, item) };
  }
  return { person: null };
};

const loadReferrals = async (profileId: string) => {
  const lists = await Promise.all(
    ROLES.map(async (role) => {
      const { data, total } = await load<IApiUser>(LISTS[role], { referredBy: profileId, limit: LIMIT });
      const mine = data.filter(({ referredBy }) =>
        (typeof referredBy === "string" ? referredBy : referredBy?._id) === profileId);
      return { people: mine.map((user) => toPerson(user, role)), total: mine.length === data.length ? total : mine.length };
    }),
  );
  return {
    total: lists.reduce((sum, list) => sum + list.total, 0),
    people: lists.flatMap((list) => list.people).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
  };
};

const loadClaims = async (profileId: string) => {
  const items = (await loadAll<IRewardClaim>("/rewards/admin/claims"))
    .filter((claim) => claim.userId?.id?._id === profileId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    total: items.length,
    items: items.map((claim) => ({
      _id: claim._id,
      product: claim.productId?.name ?? "",
      pointsSpent: claim.pointsSpent,
      cashAmount: claim.cashAmount,
      status: claim.status,
      createdAt: claim.createdAt,
    })),
  };
};

/** Points, referrals and reward claims of one user, from what the API has for admins. */
export const getUserPoints = async (
  user: { profileId: string; role: TPointsRole; referredBy: string | null },
): Promise<IUserPointsResult> => {
  const { profileId, role, referredBy } = user;
  if (!ID.test(profileId) || !Object.hasOwn(LISTS, role) || (referredBy !== null && !ID.test(referredBy)))
    return { balance: null, referrer: null, referrals: null, claims: null };

  const part = <T>(promise: Promise<T>) =>
    promise.catch((error) => {
      if (isRedirectError(error)) throw error;
      return null;
    });
  const [balance, referrer, referrals, claims] = await Promise.all([
    part(loadBalance(profileId)),
    part(loadReferrer(referredBy, role)),
    part(loadReferrals(profileId)),
    part(loadClaims(profileId)),
  ]);
  return { balance, referrer, referrals, claims };
};
