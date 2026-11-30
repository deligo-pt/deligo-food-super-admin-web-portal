"use client";

import { Button } from "@/components/ui/button";
import { ACTIVITY_ACTIONS, ACTIVITY_ENTITIES, ACTIVITY_VALUES, activityLabel } from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import type { IActivityContext, IActivityEvent, IActivityLog, IActivityPerson, IRiderRegistration } from "@/types/activity-logs.type";
import {
  activityDetail, activityFields, activityFlow, activityReason, activityRecordRows, activityRows, activitySubject, formatLogTime,
  idLabel, personHref, personName, withIdLabel,
} from "@/utils/activityLog";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CopyId, Field, IdLine, IdText, Person, RoleBadge, TypeBadge } from "./ActivityBits";

const DOT: Record<string, string> = { WARNING: "bg-amber-500", DANGER: "bg-red-500" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-white p-4 shadow-sm sm:p-6">
      <h2 className="mb-4 text-base font-semibold text-[#DC3173]">{title}</h2>
      {children}
    </section>
  );
}

interface IProps {
  log: IActivityLog | null | undefined;
  context: IActivityContext | null;
}

export default function ActivityLogDetails({ log, context }: IProps) {
  const { t, lang } = useTranslation();

  const back = (
    <Button asChild variant="ghost" className="gap-2 text-gray-600 hover:bg-[#DC3173]/10 hover:text-[#DC3173]">
      <Link href="/admin/activity-logs"><ArrowLeft size={18} />{t("back_to_activity_logs")}</Link>
    </Button>
  );

  if (!log) {
    return (
      <div className="space-y-6">
        {back}
        <p className="rounded-xl bg-white p-10 text-center text-gray-600 shadow-sm">{t(log === null ? "alog_not_found" : "alog_one_failed")}</p>
      </div>
    );
  }

  const flow = activityFlow(log);
  const reason = activityReason(log);
  const record = activityRecordRows(log, t, lang);
  const rows = activityRows(log, t, lang);
  const subject = activitySubject(log, lang);
  const detail = activityDetail(log, t, lang);
  const doc = log.entity?.document as IActivityPerson | null | undefined;
  const subjectId = doc?.userId ?? log.target?.match(/\b(?:D|FM|V|C)-[A-Z0-9]{6,}\b/)?.[0];
  const subjectName = personName(doc) || subjectId;

  const subjectNode =
    log.entityType === "ORDER" && /^ORD-/.test(subject) ? (
      <Link href={`/admin/all-orders/${subject}`} className="font-medium text-[#DC3173] hover:underline">{withIdLabel(subject, lang)}</Link>
    ) : subjectName && (flow?.subject === "alog_rider" || personHref(doc?.userId)) ? (
      <Person name={subjectName} userId={subjectId} gone={!doc || doc.isDeleted} />
    ) : withIdLabel(subject, lang);

  const step = (label: string, person: unknown) => (
    <div className="min-w-0 flex-1 rounded-lg border border-gray-200 p-3">
      <p className="mb-1 text-xs text-gray-500">{label}</p>
      <Person
        name={personName(person)}
        userId={(person as IActivityPerson | undefined)?.userId}
        gone={(person as IActivityPerson | undefined)?.isDeleted}
      />
    </div>
  );
  const arrow = <ArrowRight aria-hidden className="h-5 w-5 shrink-0 rotate-90 self-center text-[#DC3173] md:rotate-0" />;

  return (
    <div className="min-h-screen space-y-5">
      {back}

      <header className="rounded-xl border-t-4 border-[#DC3173] bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 text-xl font-bold text-gray-900 sm:text-2xl">
            {activityLabel(ACTIVITY_ACTIONS, log.action, lang)}
          </h1>
          <TypeBadge type={log.type} />
        </div>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-gray-700">
          <Clock size={16} className="text-gray-400" />
          <time dateTime={log.createdAt} className="font-medium tabular-nums">{formatLogTime(log.createdAt, lang).full}</time>
          <span className="text-sm text-gray-500">{t("alog_time_note")}</span>
        </p>
      </header>

      <Section title={t("alog_what_happened")}>
        {flow && (
          <div className="mb-5 flex flex-col gap-3 md:flex-row">
            <div className="min-w-0 flex-1 rounded-lg border border-[#DC3173]/30 bg-pink-50/50 p-3">
              <p className="mb-1 text-xs text-gray-500">{t(flow.subject)}</p>
              {subjectNode}
            </div>
            {flow.fromLabel && <>{arrow}{step(t(flow.fromLabel), flow.from)}</>}
            {flow.toLabel && <>{arrow}{step(t(flow.toLabel), flow.to)}</>}
          </div>
        )}
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label={t("alog_done_by")}>
            <Person name={log.userName} userId={log.actor?.userId} />
            {!log.actor && <span className="block text-xs font-normal text-gray-500">{t("alog_account_gone")}</span>}
            <RoleBadge role={log.role} />
          </Field>
          <Field label={t("email")}>{log.email}</Field>
          <Field label={t("alog_when")}>{formatLogTime(log.createdAt, lang).full}</Field>
          <Field label={t("updated_at")}>{formatLogTime(log.updatedAt, lang).full}</Field>
          <Field label={t("entity_type")}>{activityLabel(ACTIVITY_ENTITIES, log.entityType, lang)}</Field>
          {!flow && (
            <Field label={`${t("alog_about")} · ${activityLabel(ACTIVITY_ENTITIES, log.entityType, lang)}`}>
              {subjectNode}
              {detail && detail !== subject && <span className="block font-normal text-gray-600"><IdText text={detail} /></span>}
            </Field>
          )}
          {(flow || reason) && <Field label={t("alog_reason")} className={flow ? "" : "sm:col-span-2"}>{reason}</Field>}
        </dl>
      </Section>

      {context?.registration !== undefined && <Registration value={context.registration} />}

      {rows.length > 0 && (
        <Section title={t("alog_more")}>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => (
              <Field key={row.key} label={row.label}>
                {row.href ? <Link href={row.href} className="text-[#DC3173] hover:underline">{row.value}</Link> : row.value}
              </Field>
            ))}
          </dl>
        </Section>
      )}

      {record.length > 0 ? (
        <Section title={t("alog_record_now")}>
          <p className="-mt-2 mb-4 text-sm text-gray-500">{t("alog_record_note")}</p>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {record.map((row) => (
              <Field key={row.key} label={row.key === "userId" ? idLabel(row.value, lang) : row.label}>
                {row.key === "userId" ? <IdLine id={row.value} /> : row.value}
              </Field>
            ))}
          </dl>
        </Section>
      ) : log.entityId && (
        <Section title={t("alog_record_now")}><p className="text-sm text-gray-500">{t("alog_record_gone")}</p></Section>
      )}

      {context && <History context={context} current={log._id} />}

      <AllData log={log} />
    </div>
  );
}

function Registration({ value }: { value: IRiderRegistration | null }) {
  const { t, lang } = useTranslation();
  if (!value) {
    return <Section title={t("alog_registration")}><p className="text-sm text-gray-600">{t("alog_profile_failed")}</p></Section>;
  }
  const time = (iso?: string) => iso && formatLogTime(iso, lang).full;
  return (
    <Section title={t("alog_registration")}>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t("alog_rider")}><Person name={value.name} userId={value.userId} /></Field>
        <Field label={t("email")}>{value.email}</Field>
        <Field label={t("alog_phone")}>{value.phone}</Field>
        <Field label={t("alog_status")}>{value.status && activityLabel(ACTIVITY_VALUES, value.status, lang)}</Field>
        <Field label={t("alog_registered_at")}>{time(value.registeredAt)}</Field>
        <Field label={t("alog_how")}>
          {value.how === "self" && t("alog_how_self")}
          {value.how === "other" && value.registeredBy && (
            <>
              {t("alog_how_other").replace("{name}", () => value.registeredBy!.name)}
              {value.registeredBy.userId && value.registeredBy.userId !== value.registeredBy.name && (
                <IdLine id={value.registeredBy.userId} label={idLabel(value.registeredBy.userId, lang)} />
              )}
              <RoleBadge role={value.registeredBy.role} />
            </>
          )}
        </Field>
        <Field label={t("alog_submitted_at")}>{time(value.submittedAt)}</Field>
        <Field label={t("alog_current_manager")}>{value.manager && <Person {...value.manager} />}</Field>
        <Field label={t("alog_approved_at")}>{time(value.approvedAt)}</Field>
        <Field label={t("alog_approved_by")}>
          {value.approvedBy && <Person name={value.approvedBy.name} userId={value.approvedBy.userId} />}
        </Field>
      </dl>
    </Section>
  );
}

function History({ context, current }: { context: IActivityContext; current: string }) {
  const { t, lang } = useTranslation();

  const item = (event: IActivityEvent) => {
    const isCurrent = event.key === current;
    const reason = event.log && activityReason(event.log);
    const detail = event.log && activityDetail(event.log, t, lang);
    const label = activityLabel(ACTIVITY_ACTIONS, event.action, lang);
    return (
      <li key={event.key} aria-current={isCurrent ? "true" : undefined} className="relative pb-5 pl-7 last:pb-0">
        <span aria-hidden className="absolute bottom-0 left-[7px] top-4 w-px bg-gray-200 [li:last-child>&]:hidden" />
        <span
          aria-hidden
          className={cn("absolute left-0 top-1.5 h-[15px] w-[15px] rounded-full border-[3px] border-white", event.log ? DOT[event.log.type] ?? "bg-[#DC3173]" : "bg-gray-400")}
        />
        <div className={cn("min-w-0 space-y-0.5 break-words text-sm", isCurrent && "rounded-lg bg-pink-50 p-3 ring-1 ring-[#DC3173]/30")}>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {event.log && !isCurrent ? (
              <Link prefetch={false} href={`/admin/activity-logs/${event.key}`} className="font-semibold text-gray-900 hover:text-[#DC3173] hover:underline">{label}</Link>
            ) : (
              <span className="font-semibold text-gray-900">{label}</span>
            )}
            {isCurrent && <span className="rounded bg-[#DC3173] px-1.5 py-0.5 text-xs text-white">{t("alog_this_event")}</span>}
            {!event.log && <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">{t("alog_from_profile")}</span>}
          </p>
          <time dateTime={event.at} className="block tabular-nums text-gray-600">{formatLogTime(event.at, lang).full}</time>
          {detail && <p className="text-gray-900"><IdText text={detail} /></p>}
          {reason && <p className="text-gray-600">{t("alog_reason")}: {reason}</p>}
          {event.by && (
            <p className="text-gray-500">
              {t("alog_recorded_by_system")} {event.by.name}
              {event.by.userId && event.by.userId !== event.by.name && ` (${withIdLabel(event.by.userId, lang)})`} <RoleBadge role={event.by.role} />
            </p>
          )}
        </div>
      </li>
    );
  };

  return (
    <Section title={t("alog_history")}>
      {!context.historyLoaded && (
        <p role="alert" className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{t("alog_history_failed")}</p>
      )}
      {context.truncated && <p className="mb-4 text-sm text-gray-500">{t("alog_history_partial")}</p>}
      {context.historyLoaded && context.events.length <= 1 && (
        <p className="mb-4 text-sm text-gray-500">{t("alog_history_none")}</p>
      )}
      <ol>{context.events.map(item)}</ol>
    </Section>
  );
}

/** Every field of the log, so nothing the API sends is hidden. */
function AllData({ log }: { log: IActivityLog }) {
  const { t, lang } = useTranslation();
  const groups = activityFields(log, t, lang);
  return (
    <Section title={t("alog_all_data")}>
      <div className="space-y-6">
        {(["log", "actor", "entity", "metadata"] as const).map((group) => groups[group].length > 0 && (
          <div key={group}>
            <h3 className="mb-2 text-sm font-semibold text-gray-700">{t(`alog_group_${group}`)}</h3>
            <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {groups[group].map((field) => (
                <div key={field.path} className="grid gap-x-4 gap-y-0.5 px-3 py-2 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <dt className="break-words text-gray-500">{field.label}</dt>
                  <dd className="min-w-0 break-words text-gray-900">
                    {field.isId ? (
                      <span className="flex flex-wrap items-center gap-x-1">
                        <span className="break-all font-mono text-xs">{field.value}</span>
                        <CopyId id={field.value} />
                        {field.owner && <span className="text-gray-500">({field.owner})</span>}
                      </span>
                    ) : field.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Section>
  );
}
