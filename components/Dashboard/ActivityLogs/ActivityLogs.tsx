"use client";

import ReusableTable from "@/components/common/ReusableTable";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { ACTIVITY_ACTIONS, activityLabel } from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import type { ActivityLogResponse } from "@/types/activity-logs.type";
import { formatLogTime } from "@/utils/activityLog";
import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { TypeBadge } from "./ActivityBits";
import ActivityLogFilters from "./ActivityLogFilters";
import { getActivityLogColumns, ListRole, LogSummary, ViewLog } from "./activityLogsColumns";

export default function ActivityLogsPage({ logsData }: { logsData: ActivityLogResponse }) {
  const { t, lang } = useTranslation();
  const transition = useTransition();
  const [isPending] = transition;

  const failed = logsData.success === false;
  const logs = failed ? [] : logsData.data ?? [];
  const meta = logsData.meta ?? { page: 1, limit: 10, total: 0, totalPage: 0 };
  const empty = t(failed ? "alog_load_failed" : "no_logs_found");

  return (
    <div className="min-h-screen space-y-5">
      <TitleHeader title={t("activity_logs")} subtitle={t("track_every_important_action_inside")} />

      <ActivityLogFilters transition={transition} />

      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-gray-600">
        <span aria-live="polite">
          {!failed && t("alog_total").replace("{n}", meta.total.toLocaleString(lang === "pt" ? "pt-PT" : "en-GB"))}
        </span>
        <span>{t("alog_time_note")}</span>
      </div>

      <div className="hidden rounded-2xl bg-white p-4 shadow-md lg:block">
        <ReusableTable
          data={logs}
          meta={meta}
          columns={getActivityLogColumns({ t, lang })}
          getRowKey={(row) => row._id}
          emptyMessage={empty}
          isRefreshing={isPending}
        />
      </div>

      {/* Phones and tablets: the table would need sideways scrolling. */}
      <div className="relative space-y-3 lg:hidden">
        {isPending && (
          <div role="status" className="absolute inset-0 z-10 flex justify-center rounded-xl bg-white/60 pt-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#DC3173]" />
            <span className="sr-only">{t("loading")}</span>
          </div>
        )}
        {logs.length === 0 && <p className="rounded-xl bg-white p-8 text-center text-[#DC3173] shadow-sm">{empty}</p>}
        {logs.map((log) => (
          <article key={log._id} className="space-y-3 rounded-xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-gray-900">{activityLabel(ACTIVITY_ACTIONS, log.action, lang)}</h2>
                <time dateTime={log.createdAt} className="text-sm tabular-nums text-gray-500">
                  {formatLogTime(log.createdAt, lang).full}
                </time>
              </div>
              <ViewLog log={log} t={t} />
            </div>
            <LogSummary log={log} t={t} lang={lang} />
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span className="min-w-0 break-all">{log.userName || t("unknown_user")}</span>
              <ListRole log={log} lang={lang} />
              <TypeBadge type={log.type} />
            </div>
          </article>
        ))}
      </div>

      {meta.total > 0 && <PaginationComponent totalPages={meta.totalPage} transition={transition} />}
    </div>
  );
}
