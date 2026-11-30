"use client";

import { Badge } from "@/components/ui/badge";
import { ACTIVITY_ROLES, ACTIVITY_TYPES, activityLabel } from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { idLabel, personHref } from "@/utils/activityLog";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { Children, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

const TYPE_STYLE: Record<string, string> = {
  INFO: "bg-blue-50 text-blue-700 border-blue-200",
  WARNING: "bg-amber-50 text-amber-700 border-amber-200",
  DANGER: "bg-red-50 text-red-700 border-red-200",
};

export function TypeBadge({ type }: { type: string }) {
  const { lang } = useTranslation();
  return (
    <Badge variant="outline" className={TYPE_STYLE[type]}>
      {activityLabel(ACTIVITY_TYPES, type, lang)}
    </Badge>
  );
}

export function RoleBadge({ role }: { role?: string }) {
  const { lang } = useTranslation();
  if (!role) return null;
  return (
    <span className="inline-block whitespace-nowrap rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
      {activityLabel(ACTIVITY_ROLES, role, lang)}
    </span>
  );
}

/** Text whose IDs stay on one line: "D-JV2X90P7" must not be split at the hyphen. */
export function IdText({ text }: { text: string }) {
  return text.split(/(\b[A-Z]{1,4}-[A-Z0-9-]{5,}\b)/).map((part, index) =>
    index % 2 ? <span key={index} className="whitespace-nowrap">{part}</span> : part);
}

/** An ID with its name, and a button to copy it. */
export function IdLine({ id, label }: { id: string; label?: string }) {
  return (
    <span className="mt-0.5 flex flex-wrap items-center gap-x-1 text-xs font-normal text-gray-500">
      {label && <span>{label}:</span>}
      <span className="break-all font-mono text-gray-700">{id}</span>
      <CopyId id={id} />
    </span>
  );
}

export function CopyId({ id }: { id: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
    } catch {
      toast.error(t("alog_copy_failed"));
    }
  };
  const label = `${t(copied ? "alog_copied" : "alog_copy")}: ${id}`;
  return (
    <button type="button" onClick={copy} title={label} aria-label={label}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-[#DC3173]">
      {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/** A name with its ID, linked to its admin page when it has one. */
export function Person({ name, userId, gone = false }: { name?: string; userId?: string; gone?: boolean }) {
  const { t, lang } = useTranslation();
  if (!name && !userId) return <span className="italic text-gray-400">{t("alog_not_recorded")}</span>;
  const href = gone ? undefined : personHref(userId);
  return (
    <span className="min-w-0 break-words">
      {href ? (
        <Link prefetch={false} href={href} className="font-medium text-[#DC3173] hover:underline">{name || userId}</Link>
      ) : (
        <span className="font-medium text-gray-900">{name || userId}</span>
      )}
      {userId && <IdLine id={userId} label={idLabel(userId, lang)} />}
    </span>
  );
}

export function Field({ label, children, className }: { label: string; children?: ReactNode; className?: string }) {
  const { t } = useTranslation();
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-gray-900">
        {Children.toArray(children).some((child) => child !== "") ? children : <span className="font-normal italic text-gray-400">{t("alog_not_recorded")}</span>}
      </dd>
    </div>
  );
}
