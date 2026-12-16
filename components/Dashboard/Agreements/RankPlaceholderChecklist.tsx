"use client";

import { useTranslation } from "@/hooks/use-translation";
import {
  findMissingRankPlaceholders,
  hasPosPaymentWidget,
  RANK_PLACEHOLDERS,
} from "@/utils/agreement-placeholders";
import { AlertTriangle, Award, CheckCircle2, CircleDashed, Info } from "lucide-react";

type TPartsLike = Parameters<typeof findMissingRankPlaceholders>[0];

/** Which of the four rank placeholders the vendor agreement already contains. */
export default function RankPlaceholderChecklist({ parts }: { parts: TPartsLike }) {
  const { t } = useTranslation();
  const missing = findMissingRankPlaceholders(parts);
  const complete = missing.length === 0;
  const posMarked = hasPosPaymentWidget(parts);

  return (
    <div
      className={`rounded-xl border p-4 ${
        complete ? "border-green-200 bg-green-50/60" : "border-amber-200 bg-amber-50/70"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2">
          <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#DC3173]" />
          <div>
            <p className="font-semibold text-gray-900">{t("rank_placeholders")}</p>
            <p className="text-sm text-gray-600">{t("rank_placeholders_hint")}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            complete ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
          }`}
        >
          {RANK_PLACEHOLDERS.length - missing.length} / {RANK_PLACEHOLDERS.length}
        </span>
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {RANK_PLACEHOLDERS.map((ph) => {
          const found = !missing.includes(ph);
          return (
            <li
              key={ph}
              className="flex items-center justify-between gap-2 rounded-lg border border-white bg-white px-3 py-2 shadow-xs"
            >
              <code className="font-mono text-sm text-gray-800">{ph}</code>
              {found ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {t("placeholder_found")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                  <CircleDashed className="h-4 w-4" />
                  {t("placeholder_missing")}
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {!complete && (
        <p className="mt-3 flex items-start gap-2 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {t("missing_placeholders_cannot_publish")}
        </p>
      )}
      {!posMarked && (
        <p className="mt-2 flex items-start gap-2 text-sm text-gray-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          {t("pos_widget_not_marked")}
        </p>
      )}
    </div>
  );
}
