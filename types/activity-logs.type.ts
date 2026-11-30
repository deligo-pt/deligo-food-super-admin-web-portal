import { TMeta } from ".";

export type ActivityLogType = "INFO" | "WARNING" | "DANGER" | string;

export interface IActivityPerson {
  _id?: string;
  userId?: string;
  isDeleted?: boolean;
  name?: { firstName?: string; lastName?: string };
}

export interface IActivityLog {
  _id: string;
  authUserId: string;
  userName: string;
  email: string;
  role: string;
  action?: string;
  target: string;
  entityType?: string;
  entityId?: string;
  type: ActivityLogType;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, unknown>;
  /** null when the account no longer exists. */
  actor?: { _id?: string; userId?: string; profileId?: string; email?: string; role?: string } | null;
  /** `document` is null when the record no longer exists. */
  entity?: { type?: string; id?: string; document?: Record<string, unknown> | null } | null;
}

export interface ActivityLogResponse {
  success?: boolean;
  meta: TMeta;
  data: IActivityLog[];
}

/** One line of a history. Without `log` it comes from the rider's profile. */
export interface IActivityEvent {
  key: string;
  action: string;
  at: string;
  by?: { name: string; userId?: string; role?: string };
  log?: IActivityLog;
}

/** A value the API doesn't have is undefined, and shown as "Not recorded". */
export interface IRiderRegistration {
  name?: string;
  userId?: string;
  email?: string;
  phone?: string;
  status?: string;
  registeredAt?: string;
  how?: "self" | "other";
  registeredBy?: { name: string; userId?: string; role?: string };
  submittedAt?: string;
  approvedAt?: string;
  approvedBy?: { name: string; userId?: string; role?: string };
  manager?: { name: string; userId?: string };
}

export interface IActivityContext {
  /** false: the history could not be loaded (not the same as having none). */
  historyLoaded: boolean;
  truncated: boolean;
  events: IActivityEvent[];
  /** null: the profile could not be loaded. undefined: not about a rider. */
  registration?: IRiderRegistration | null;
}
