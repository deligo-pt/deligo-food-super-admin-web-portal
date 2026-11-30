import type { IActivityLog } from "./activity-logs.type";

export const FLEET_ACTIVITY_TABS = ["actions", "account", "riders", "logins", "all"] as const;
export type FleetActivityTab = (typeof FLEET_ACTIVITY_TABS)[number];

export interface IFleetLogin {
  _id: string;
  userId?: string;
  loginAt: string;
  status: string;
  failureReason?: string;
  ipAddress?: string;
  browser?: string;
  os?: string;
  userAgent?: string;
  city?: string;
  country?: string;
}

export type IFleetActivityItem =
  | { kind: "log"; id: string; at: string; log: IActivityLog }
  | { kind: "login"; id: string; at: string; login: IFleetLogin };

export interface IFleetActivityResult {
  success: boolean;
  items: IFleetActivityItem[];
  total: number;
  /** Older events exist that were not loaded. */
  truncated: boolean;
  /** null: no login account could be matched to this fleet manager. */
  accountId: string | null;
}

export interface IFleetActivityOverview {
  success: boolean;
  accountId: string | null;
  lastLogin?: IFleetLogin;
  approvedBy?: { name: string; userId?: string };
}
