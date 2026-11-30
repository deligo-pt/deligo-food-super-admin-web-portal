"use client";

import { Field, IdText, Person, RoleBadge, TypeBadge } from "@/components/Dashboard/ActivityLogs/ActivityBits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ACTIVITY_ACTIONS, ACTIVITY_VALUES, activityLabel } from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { getFleetManagerActivity, getFleetManagerOverview } from "@/services/dashboard/fleet-manager/fleet-manager-activity.service";
import {
  FLEET_ACTIVITY_TABS,
  type FleetActivityTab, type IFleetActivityItem, type IFleetActivityOverview, type IFleetActivityResult, type IFleetLogin,
} from "@/types/fleet-manager-activity.type";
import { activityDetail, activityReason, activitySubject, formatLogTime } from "@/utils/activityLog";
import { readDevice, readIp } from "@/utils/loginDevice";
import { useInView } from "framer-motion";
import { ChevronLeft, ChevronRight, Eye, Loader2, LogIn, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const LIMIT = 10;

interface IProps {
  manager: {
    _id: string;
    email: string;
    status?: string;
    createdAt: string;
    submittedForApprovalAt?: string | null;
    approvedOrRejectedOrBlockedAt?: string | null;
  };
}

const FAILED: IFleetActivityResult = { success: false, items: [], total: 0, truncated: false, accountId: null };

export default function FleetManagerActivity({ manager }: IProps) {
  const { t, lang } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  // Loaded only when the card is reached: the API allows 100 requests a minute.
  const inView = useInView(ref, { once: true, margin: "200px" });

  const { _id, email, createdAt } = manager;
  const [overview, setOverview] = useState<IFleetActivityOverview | null>(null);
  const [overviewTry, setOverviewTry] = useState(0);
  const [tab, setTab] = useState<FleetActivityTab>("actions");
  const [page, setPage] = useState(1);
  const [tries, setTries] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; result: IFleetActivityResult } | null>(null);

  useEffect(() => {
    if (!inView) return;
    let current = true;
    getFleetManagerOverview({ profileId: _id, email, createdAt })
      .catch(() => ({ success: false, accountId: null }))
      .then((result) => current && setOverview(result));
    return () => { current = false; };
  }, [inView, _id, email, createdAt, overviewTry]);

  const ready = overview?.success === true;
  const accountId = overview?.accountId ?? null;
  const key = `${tab}-${page}-${tries}`;
  useEffect(() => {
    if (!ready) return;
    let current = true;
    getFleetManagerActivity({ profileId: _id, accountId, tab, page, limit: LIMIT })
      .catch(() => FAILED)
      // An answer for a tab that has been left is dropped.
      .then((result) => current && setLoaded({ key, result }));
    return () => { current = false; };
  }, [ready, _id, accountId, tab, page, key]);

  const loading = overview === null || (ready && loaded?.key !== key);
  const result = loaded?.result;
  const failed = overview?.success === false || (!loading && result?.success === false);
  const retry = () => {
    if (!ready) setOverview(null);
    if (!ready) setOverviewTry((n) => n + 1);
    setTries((n) => n + 1);
  };
  const choose = (next: FleetActivityTab) => {
    if (next === tab) return;
    setTab(next);
    setPage(1);
    setLoaded(null);
  };

  const time = (iso?: string | null) => iso && formatLogTime(iso, lang).full;
  const decided = ["APPROVED", "REJECTED", "BLOCKED"].includes(manager.status ?? "");
  const pending = <Loader2 className="h-4 w-4 animate-spin text-gray-400" />;
  const pages = Math.max(1, Math.ceil((result?.total ?? 0) / LIMIT));

  return (
    <div ref={ref} className="space-y-5">
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label={t("alog_registered_at")}>{time(createdAt)}</Field>
        <Field label={t("alog_submitted_at")}>{time(manager.submittedForApprovalAt)}</Field>
        {decided && (
          <Field label={activityLabel(ACTIVITY_VALUES, manager.status, lang)}>{time(manager.approvedOrRejectedOrBlockedAt)}</Field>
        )}
        {manager.status === "APPROVED" && (
          <Field label={t("alog_approved_by")}>
            {overview === null ? pending : overview.approvedBy && <Person {...overview.approvedBy} />}
          </Field>
        )}
        <Field label={t("fma_last_login")}>
          {overview === null ? pending : overview.lastLogin && time(overview.lastLogin.loginAt)}
        </Field>
      </dl>

      <div className="border-t border-gray-100 pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label={t("activity_logs")} className="flex flex-wrap gap-2">
            {FLEET_ACTIVITY_TABS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={tab === item}
                onClick={() => choose(item)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  tab === item ? "border-[#DC3173] bg-[#DC3173] text-white" : "border-gray-200 text-gray-600 hover:border-[#DC3173]/40 hover:text-[#DC3173]",
                )}
              >
                {t(`fma_tab_${item}`)}
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-500">{t("alog_time_note")}</span>
        </div>
        <p className="mb-3 text-sm text-gray-500">{t(`fma_help_${tab}`)}</p>

        {failed ? (
          <div role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            <p>{t("fma_failed")}</p>
            <Button variant="outline" size="sm" onClick={retry} className="mt-3 gap-2"><RotateCw className="h-4 w-4" />{t("refresh")}</Button>
          </div>
        ) : (
          <div className="relative min-h-24" aria-busy={loading}>
            {loading && (
              <div role="status" className="absolute inset-0 z-10 flex items-center justify-center gap-2 rounded-lg bg-white/70 text-sm text-gray-600">
                <Loader2 className="h-5 w-5 animate-spin text-[#DC3173]" />{t("loading")}
              </div>
            )}
            {!loading && ready && accountId === null && tab !== "riders" && (
              <p className="mb-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-600">{t("fma_no_account")}</p>
            )}
            {result?.success && (
              <>
                {result.items.length === 0 && !loading && <p className="py-6 text-center text-sm text-gray-500">{t(`fma_none_${tab}`)}</p>}
                <ul className="divide-y divide-gray-100">
                  {result.items.map((item) => <Row key={`${item.kind}-${item.id}`} item={item} profileId={_id} />)}
                </ul>
                {result.truncated && <p className="mt-3 text-sm text-gray-500">{t("alog_history_partial")}</p>}
              </>
            )}
          </div>
        )}

        {!failed && !!result?.total && (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm text-gray-600">
            <span aria-live="polite">
              {t("alog_total").replace("{n}", String(result.total))} · {t("fma_page").replace("{page}", String(page)).replace("{pages}", String(pages))}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" disabled={loading || page <= 1} onClick={() => setPage(page - 1)} aria-label={t("fma_previous")}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" disabled={loading || page >= pages} onClick={() => setPage(page + 1)} aria-label={t("fma_next")}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ item, profileId }: { item: IFleetActivityItem; profileId: string }) {
  const { t, lang } = useTranslation();
  const { date, time } = formatLogTime(item.at, lang);
  return (
    <li className="flex flex-col gap-1 py-3 sm:flex-row sm:gap-5">
      <time dateTime={item.at} className="shrink-0 text-sm tabular-nums text-gray-500 sm:w-28">
        <span className="text-gray-900 sm:block">{date}</span> {time}
      </time>
      {item.kind === "login" ? <Login login={item.login} /> : (
        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5 break-words text-sm">
            <p className="flex flex-wrap items-center gap-2 font-medium text-gray-900">
              {activityLabel(ACTIVITY_ACTIONS, item.log.action, lang)}
              <Direction item={item} profileId={profileId} />
              {item.log.type !== "INFO" && <TypeBadge type={item.log.type} />}
            </p>
            <Summary item={item} />
            <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-gray-500">
              {t("alog_recorded_by_system")} {item.log.userName || t("unknown_user")}
              {item.log.actor?.profileId !== profileId && <RoleBadge role={item.log.role} />}
            </p>
          </div>
          <Link
            prefetch={false}
            href={`/admin/activity-logs/${item.log._id}`}
            title={t("view_details")}
            aria-label={t("view_details")}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-[#DC3173]/10 hover:text-[#DC3173]"
          >
            <Eye size={18} />
          </Link>
        </div>
      )}
    </li>
  );
}

type LogItem = Extract<IFleetActivityItem, { kind: "log" }>;

/** Whether the rider joined this fleet manager or left them. */
function Direction({ item, profileId }: { item: LogItem; profileId: string }) {
  const { t } = useTranslation();
  const meta = item.log.metadata ?? {};
  const joined = meta.fleetManagerId === profileId || meta.toFleetManagerId === profileId;
  const left = !joined && meta.fromFleetManagerId === profileId;
  if (!joined && !left) return null;
  return (
    <Badge variant="outline" className={joined ? "border-green-200 bg-green-50 text-green-700" : "border-gray-200 bg-gray-50 text-gray-600"}>
      {t(joined ? "fma_joined" : "fma_left")}
    </Badge>
  );
}

function Summary({ item }: { item: LogItem }) {
  const { t, lang } = useTranslation();
  const subject = activitySubject(item.log, lang, false);
  const detail = activityDetail(item.log, t, lang, false);
  const reason = activityReason(item.log);
  return (
    <>
      <p className="text-gray-700"><IdText text={subject} />{detail && detail !== subject && <> · <IdText text={detail} /></>}</p>
      {reason && <p className="text-gray-500">{t("alog_reason")}: {reason}</p>}
    </>
  );
}

function Login({ login }: { login: IFleetLogin }) {
  const { t, lang } = useTranslation();
  const device = readDevice(login.userAgent);
  const known = (value?: string) => (value && value !== "Unknown" ? value : undefined);
  const success = login.status === "SUCCESS";
  const place = [known(login.city), known(login.country)].filter(Boolean).join(", ");
  const parts = [device.browser ?? known(login.browser), device.system ?? known(login.os), device.model, place].filter(Boolean);
  return (
    <div className="min-w-0 space-y-0.5 break-words text-sm">
      <p className="flex flex-wrap items-center gap-2 font-medium text-gray-900">
        <LogIn className="h-4 w-4 text-gray-400" />
        {t(success ? "fma_login_ok" : "fma_login_failed")}
        {!success && login.failureReason && (
          <Badge variant="outline" className="border-red-200 bg-red-50 text-red-700">{activityLabel(ACTIVITY_VALUES, login.failureReason, lang)}</Badge>
        )}
      </p>
      <p className="text-gray-700">{t("fma_device")}: {parts.join(" · ") || t("alog_not_recorded")}</p>
      <p className="text-gray-500">{t("fma_ip")}: {readIp(login.ipAddress) ?? t("alog_not_recorded")}</p>
    </div>
  );
}
