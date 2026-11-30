"use server";

import { serverFetch } from "@/lib/fetchHelper";
import type { IActivityLog } from "@/types/activity-logs.type";
import {
  FLEET_ACTIVITY_TABS,
  type FleetActivityTab, type IFleetActivityItem, type IFleetActivityOverview, type IFleetActivityResult, type IFleetLogin,
} from "@/types/fleet-manager-activity.type";
import { catchAsync } from "@/utils/catchAsync";

const API_PAGE = 100;
const MAX_PAGES = 5;
const ID = /^[0-9a-f]{24}$/i;

class LoadError extends Error {}

const load = async <T>(path: string, query: Record<string, string | number>) => {
  const params = new URLSearchParams(Object.entries(query).map(([key, value]) => [key, String(value)]));
  const result = await catchAsync<T[]>(async () =>
    (await serverFetch.get(`${path}?${params}`, { cache: "no-store" })).json());
  if (!result.success) throw new LoadError(result.message);
  return { data: (result.data as T[] | null) ?? [], total: result.meta?.total ?? 0, pages: result.meta?.totalPage ?? 0 };
};

const loadLogs = (query: Record<string, string | number>) =>
  load<IActivityLog>("/activity-logs", { sortBy: "-createdAt", ...query });
const loadLogins = (query: Record<string, string | number>) =>
  load<IFleetLogin>("/login-histories", { sortBy: "-loginAt", ...query });

interface Manager {
  profileId: string;
  email: string;
  createdAt: string;
}

/**
 * The login account of a fleet manager, which the profile doesn't hold. The
 * same email can have a customer account too, or an earlier deleted one, so an
 * account only counts when it is tied to this profile, or is the only fleet
 * manager account that has logged in since the profile was made.
 */
const findAccount = async ({ profileId, email, createdAt }: Manager): Promise<string | null> => {
  const own = await loadLogs({ email, role: "FLEET_MANAGER", limit: API_PAGE });
  const log = own.data.find((item) => item.actor?.profileId === profileId);
  if (log) return log.authUserId;

  const logins = await loadLogins({ email, userRole: "FLEET_MANAGER", limit: API_PAGE });
  const since = new Date(createdAt).getTime();
  const accounts = new Set(
    logins.data.filter((item) => item.userId && new Date(item.loginAt).getTime() >= since).map((item) => item.userId!));
  return accounts.size === 1 ? [...accounts][0] : null;
};

const valid = ({ profileId, email, createdAt }: Manager) =>
  ID.test(profileId) && typeof email === "string" && email.length > 0 && !Number.isNaN(new Date(createdAt).getTime());

export const getFleetManagerOverview = async (manager: Manager): Promise<IFleetActivityOverview> => {
  if (!valid(manager)) return { success: false, accountId: null };
  try {
    const accountId = await findAccount(manager);
    const [logins, approvals] = await Promise.all([
      accountId ? loadLogins({ userId: accountId, status: "SUCCESS", limit: 1 }) : null,
      loadLogs({ entityId: manager.profileId, action: "USER_APPROVED", limit: 1 }),
    ]);
    const approval = approvals.data[0];
    return {
      success: true,
      accountId,
      lastLogin: logins?.data[0],
      approvedBy: approval && { name: approval.userName, userId: approval.actor?.userId },
    };
  } catch (error) {
    if (error instanceof LoadError) return { success: false, accountId: null };
    throw error;
  }
};

const asItem = (log: IActivityLog): IFleetActivityItem => ({ kind: "log", id: log._id, at: log.createdAt, log });
const asLogin = (login: IFleetLogin): IFleetActivityItem => ({ kind: "login", id: login._id, at: login.loginAt, login });

/** One page, newest first. `accountId` is the one the overview found. */
export const getFleetManagerActivity = async (input: {
  profileId: string;
  accountId: string | null;
  tab: FleetActivityTab;
  page: number;
  limit: number;
}): Promise<IFleetActivityResult> => {
  const { profileId, accountId, tab } = input;
  const failed = { success: false, items: [], total: 0, truncated: false, accountId };
  if (!ID.test(profileId) || (accountId !== null && !ID.test(accountId)) || !FLEET_ACTIVITY_TABS.includes(tab)) return failed;
  const page = Math.max(1, Math.floor(Number(input.page)) || 1);
  const limit = Math.min(50, Math.max(1, Math.floor(Number(input.limit)) || 10));

  const sources: Record<string, string>[] = [];
  const has = (name: FleetActivityTab) => tab === name || tab === "all";
  if (has("actions") && accountId) sources.push({ authUserId: accountId });
  if (has("account")) {
    sources.push({ entityId: profileId });
    if (accountId) sources.push({ entityId: accountId });
  }
  if (has("riders")) {
    ["fleetManagerId", "fromFleetManagerId", "toFleetManagerId"].forEach((key) => sources.push({ [`metadata.${key}`]: profileId }));
  }
  const withLogins = has("logins") && !!accountId;

  try {
    // One source: the API can do the paging.
    if (sources.length + Number(withLogins) === 1) {
      const result = withLogins
        ? await loadLogins({ userId: accountId!, page, limit }).then((r) => ({ ...r, items: r.data.map(asLogin) }))
        : await loadLogs({ ...sources[0], page, limit }).then((r) => ({ ...r, items: r.data.map(asItem) }));
      return { success: true, items: result.items, total: result.total, truncated: false, accountId };
    }

    // Several: each gives its newest, enough for this page, and they are merged.
    let truncated = false;
    const collect = async <T>(fetchPage: (n: number) => Promise<{ data: T[]; total: number; pages: number }>, needed: number) => {
      const data: T[] = [];
      let pages = 1;
      let total = 0;
      for (let n = 1; n <= Math.min(pages, MAX_PAGES) && data.length < needed; n++) {
        const result = await fetchPage(n);
        data.push(...result.data);
        ({ pages, total } = result);
      }
      return { data, total };
    };
    const [logins, ...groups] = await Promise.all([
      withLogins
        ? collect((n) => loadLogins({ userId: accountId!, page: n, limit: API_PAGE }), page * limit)
        : { data: [] as IFleetLogin[], total: 0 },
      // All of them: the same log can be in two groups, and is counted once.
      ...sources.map((query) => collect((n) => loadLogs({ ...query, page: n, limit: API_PAGE }), Infinity)),
    ]);
    const logs = new Map<string, IActivityLog>();
    groups.forEach((group) => {
      if (group.data.length < group.total) truncated = true;
      group.data.forEach((log) => logs.set(log._id, log));
    });
    const maxLogins = Math.min(logins.total, API_PAGE * MAX_PAGES);
    if (maxLogins < logins.total) truncated = true;

    const merged = [...[...logs.values()].map(asItem), ...logins.data.map(asLogin)]
      .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
    return {
      success: true,
      items: merged.slice((page - 1) * limit, page * limit),
      total: logs.size + maxLogins,
      truncated,
      accountId,
    };
  } catch (error) {
    if (error instanceof LoadError) return failed;
    throw error;
  }
};
