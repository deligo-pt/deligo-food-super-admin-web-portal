import type { Column } from "@/components/common/ReusableTable";
import { ACTIVITY_ACTIONS, ACTIVITY_ROLES, activityLabel, type Lang } from "@/consts/activity-logs.const";
import type { IActivityLog } from "@/types/activity-logs.type";
import { activityDetail, activityReason, activitySubject, formatLogTime } from "@/utils/activityLog";
import { Activity, Clock, Eye, FileText, Info, User } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { IdText, RoleBadge, TypeBadge } from "./ActivityBits";

interface Params {
  t: (key: string) => string;
  lang: Lang;
}

const header = (icon: ReactNode, label: string) => (
  <div className="flex items-center gap-2 font-medium text-[#DC3173]">{icon}<span>{label}</span></div>
);

/** What it was about, then where it went, then why. */
export function LogSummary({ log, t, lang }: Params & { log: IActivityLog }) {
  const subject = activitySubject(log, lang, false);
  // "Account approved" already says "Approved".
  const repeats = log.metadata?.newStatus && !log.metadata.previousStatus && /^USER_(APPROVED|REJECTED|BLOCKED)$/.test(log.action ?? "");
  const detail = repeats ? "" : activityDetail(log, t, lang, false);
  const reason = activityReason(log);
  return (
    <div className="min-w-0 whitespace-normal break-words text-sm">
      <p className="font-medium text-gray-900"><IdText text={subject} /></p>
      {detail && detail !== subject && <p className="text-gray-600"><IdText text={detail} /></p>}
      {reason && <p className="line-clamp-2 text-xs text-gray-500">{t("alog_reason")}: {reason}</p>}
    </div>
  );
}

/** The role, unless the name already says it ("Super Admin"). */
export function ListRole({ log, lang }: { log: IActivityLog; lang: Lang }) {
  return activityLabel(ACTIVITY_ROLES, log.role, lang) === log.userName ? null : <RoleBadge role={log.role} />;
}

export function ViewLog({ log, t }: { log: IActivityLog; t: Params["t"] }) {
  return (
    <Link
      // The API allows 100 requests a minute: ten logs must not be loaded ahead.
      prefetch={false}
      href={`/admin/activity-logs/${log._id}`}
      title={t("view_details")}
      aria-label={t("view_details")}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-[#DC3173]/10 hover:text-[#DC3173]"
    >
      <Eye size={18} />
    </Link>
  );
}

export function getActivityLogColumns({ t, lang }: Params): Column<IActivityLog>[] {
  return [
    {
      header: header(<Clock size={16} />, t("alog_when")),
      accessor: (log) => {
        const { date, time } = formatLogTime(log.createdAt, lang);
        return (
          <time dateTime={log.createdAt} className="block whitespace-nowrap text-sm">
            <span className="block font-medium text-gray-900">{date}</span>
            <span className="tabular-nums text-gray-500">{time}</span>
          </time>
        );
      },
    },
    {
      header: header(<User size={16} />, t("alog_who")),
      accessor: (log) => (
        <div className="max-w-56 space-y-1 whitespace-normal break-words text-sm">
          <p className="font-medium text-gray-900">{log.userName || t("unknown_user")}</p>
          {log.email !== log.userName && <p className="text-xs text-gray-500">{log.email}</p>}
          <ListRole log={log} lang={lang} />
        </div>
      ),
    },
    {
      header: header(<Activity size={16} />, t("alog_what")),
      accessor: (log) => (
        <span className="block min-w-40 max-w-60 whitespace-normal text-sm font-medium text-gray-900">
          {activityLabel(ACTIVITY_ACTIONS, log.action, lang)}
        </span>
      ),
    },
    {
      header: header(<FileText size={16} />, t("alog_details")),
      accessor: (log) => <div className="min-w-56 max-w-md"><LogSummary log={log} t={t} lang={lang} /></div>,
    },
    {
      header: header(<Info size={16} />, t("type")),
      accessor: (log) => <TypeBadge type={log.type} />,
    },
    {
      header: <span className="font-medium text-[#DC3173]">{t("actions")}</span>,
      className: "text-right",
      accessor: (log) => <ViewLog log={log} t={t} />,
    },
  ];
}
