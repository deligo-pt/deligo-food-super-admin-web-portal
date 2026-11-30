import { serverFetch } from "@/lib/fetchHelper";
import type {
  IActivityContext, IActivityEvent, IActivityLog, IRiderRegistration,
} from "@/types/activity-logs.type";
import { personName } from "@/utils/activityLog";
import { catchAsync } from "@/utils/catchAsync";

// Never cached: a log that was just written must be on the page.
const get = <T>(url: string) =>
  catchAsync<T>(async () => (await serverFetch.get(url, { cache: "no-store" })).json());

export const getAllActivityLogs = (queryString?: string) =>
  get<IActivityLog[]>(`/activity-logs${queryString ? `?${queryString}` : ""}`);

/** The log, null when there is none, or undefined when it could not be loaded. */
export const getSingleActivityLog = async (id: string): Promise<IActivityLog | null | undefined> => {
  // The API answers an ID that can't exist with an error.
  if (!/^[0-9a-f]{24}$/i.test(id)) return null;
  const result = await get<IActivityLog>(`/activity-logs/${encodeURIComponent(id)}`);
  return result.success ? ((result.data as IActivityLog | null) ?? null) : undefined;
};

const PAGE_SIZE = 100;
const MAX_PAGES = 5;

/** The newest logs that match, or null if any page fails. */
const findLogs = async (query: string) => {
  const logs: IActivityLog[] = [];
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
    const result = await getAllActivityLogs(`${query}&sortBy=-createdAt&limit=${PAGE_SIZE}&page=${page}`);
    if (!result.success) return null;
    logs.push(...((result.data as IActivityLog[]) ?? []));
    pages = result.meta?.totalPage ?? 1;
  }
  return { logs, truncated: pages > MAX_PAGES };
};

interface Profile {
  _id?: string;
  userId?: string;
  name?: { firstName?: string; lastName?: string };
  email?: string;
  contactNumber?: string;
  status?: string;
  createdAt?: string;
  submittedForApprovalAt?: string;
  approvedOrRejectedOrBlockedAt?: string;
  approvedBy?: Party | null;
  registeredBy?: { id?: Party | null } | null;
  currentFleetManagerId?: Party | null;
}
interface Party {
  userId?: string;
  role?: string;
  name?: { firstName?: string; lastName?: string };
  businessDetails?: { businessName?: string };
}

const party = (value?: Party | null) => {
  const name = personName(value) || value?.businessDetails?.businessName || "";
  if (!name) return undefined;
  const business = value?.businessDetails?.businessName?.trim();
  return { name: name === value?.userId && business ? business : name, userId: value?.userId, role: value?.role };
};

const logBy = (log: IActivityLog) => ({ name: log.userName, userId: log.actor?.userId, role: log.role });

const REGISTRATION = ["USER_REGISTERED", "USER_ONBOARDED"];
const PEOPLE = ["DELIVERY_PARTNER", "VENDOR", "SUB_VENDOR", "FLEET_MANAGER", "CUSTOMER", "ADMIN", "AUTH_USER"];
/** A login account and its profile are created in the same request. */
const SAME_MOMENT = 60_000;

/**
 * Everything recorded about what one log is about. A person has two IDs: their
 * registration is logged under the login account, the rest under the profile.
 * The email can't join them alone: a deleted account's email can be used again.
 */
export const getActivityContext = async (log: IActivityLog): Promise<IActivityContext> => {
  const person = !!log.entityType && PEOPLE.includes(log.entityType);
  const isSelf = !!log.entityId && log.entityId === log.authUserId;
  const doc = log.entity?.document;
  const profileId =
    (isSelf ? log.actor?.profileId : undefined) ??
    (log.entityType === "AUTH_USER" && typeof doc?.profileId === "string" ? doc.profileId : undefined);

  const isRider = log.entityType === "DELIVERY_PARTNER";
  const riderId =
    (typeof doc?.userId === "string" && doc.userId.startsWith("D-") ? doc.userId : undefined) ??
    log.target?.match(/\bD-[A-Z0-9]+\b/)?.[0] ??
    (isRider && isSelf ? log.actor?.userId : undefined);

  const ids = [...new Set([log.entityId, profileId].filter((id): id is string => !!id))];
  const [profileResult, ...found] = await Promise.all([
    isRider && riderId ? get<Profile>(`/delivery-partners/${encodeURIComponent(riderId)}`) : null,
    ...ids.map((id) => findLogs(`entityId=${id}`)),
  ]);

  const profile = profileResult?.success ? (profileResult.data as Profile | null) : null;
  let historyLoaded = found.every(Boolean);
  let truncated = found.some((result) => result?.truncated);
  const logs = new Map<string, IActivityLog>([[log._id, log]]);
  found.forEach((result) => result?.logs.forEach((item) => logs.set(item._id, item)));

  if (person) {
    const pid = profile?._id ?? profileId ?? log.entityId;
    const authId = [...logs.values()].find((item) => item.actor?.profileId === pid)?.authUserId;
    if (authId && !ids.includes(authId)) {
      const own = await findLogs(`entityId=${authId}`);
      historyLoaded &&= !!own;
      truncated ||= !!own?.truncated;
      own?.logs.forEach((item) => logs.set(item._id, item));
    }
    const hasRegistration = [...logs.values()].some((item) => REGISTRATION.includes(item.action ?? ""));
    if (!hasRegistration && profile?.email && profile.createdAt) {
      const created = new Date(profile.createdAt).getTime();
      const email = profile.email.toLowerCase();
      for (const action of REGISTRATION) {
        const byEmail = await findLogs(`action=${action}&searchTerm=${encodeURIComponent(profile.email)}`);
        historyLoaded &&= !!byEmail;
        byEmail?.logs
          .filter((item) =>
            item.target?.toLowerCase() === email &&
            Math.abs(new Date(item.createdAt).getTime() - created) < SAME_MOMENT)
          .forEach((item) => logs.set(item._id, item));
      }
    }
  }

  const events: IActivityEvent[] = [...logs.values()].map((item) => ({
    key: item._id, action: item.action ?? "", at: item.createdAt, by: logBy(item), log: item,
  }));
  const first = (...actions: string[]) =>
    events.filter((event) => actions.includes(event.action)).sort((a, b) => a.at.localeCompare(b.at))[0];
  const last = (...actions: string[]) =>
    events.filter((event) => actions.includes(event.action)).sort((a, b) => b.at.localeCompare(a.at))[0];

  let registration: IRiderRegistration | null | undefined;
  if (isRider) {
    registration = null;
    if (profile) {
      const registered = first(...REGISTRATION);
      const by = party(profile.registeredBy?.id);
      const onboardedBy = registered?.action === "USER_ONBOARDED" ? registered.by : undefined;
      const submitted = last("USER_APPROVAL_SUBMITTED");
      const approved = last("USER_APPROVED");
      const approvedOnProfile = profile.status === "APPROVED" ? profile.approvedOrRejectedOrBlockedAt : undefined;
      const registeredBy = by ?? onboardedBy;
      registration = {
        name: personName(profile) || undefined,
        userId: profile.userId,
        email: profile.email,
        phone: profile.contactNumber,
        status: profile.status,
        registeredAt: registered?.at ?? profile.createdAt,
        how: registeredBy ? "other" : registered?.action === "USER_REGISTERED" ? "self" : undefined,
        registeredBy,
        submittedAt: submitted?.at ?? profile.submittedForApprovalAt,
        approvedAt: approved?.at ?? approvedOnProfile,
        approvedBy: approved?.by ?? (approvedOnProfile ? party(profile.approvedBy) : undefined),
        manager: party(profile.currentFleetManagerId),
      };

      // Riders from before the logs began: what their profile still knows.
      const add = (action: string, at?: string, who?: IActivityEvent["by"]) =>
        at && events.push({ key: `profile-${action}`, action, at, by: who });
      if (!truncated && historyLoaded) {
        if (!registered) add("USER_REGISTERED", profile.createdAt, registeredBy);
        if (!submitted) add("USER_APPROVAL_SUBMITTED", profile.submittedForApprovalAt);
        if (!approved && !last("USER_UNBLOCKED", "USER_BLOCKED")) {
          add("USER_APPROVED", approvedOnProfile, party(profile.approvedBy));
        }
      }
    }
  }

  // Oldest first, read as a story.
  events.sort((a, b) => a.at.localeCompare(b.at));
  return { historyLoaded, truncated, events, registration };
};
