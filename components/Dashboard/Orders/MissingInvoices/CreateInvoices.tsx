"use client";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import { backfillInvoicesReq } from "@/services/dashboard/missing-invoices/missing-invoices.service";
import { TBackfillStop, TMissingInvoice } from "@/types/missing-invoice.type";
import {
  isOutcomeUnknown,
  MAX_ORDERS,
  runInvoiceBackfill,
  TBackfillSummary,
} from "@/utils/invoiceBackfill";
import { syncErrorText } from "@/utils/missingInvoices";
import { FilePlus2, Loader2, SearchCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const STOP_TEXT: Record<TBackfillStop, string> = {
  busy: "mi_busy",
  forbidden: "mi_forbidden",
  refused: "mi_refused",
  noAnswer: "mi_no_answer",
};

type TCheck = {
  /** The list that was checked. Another list needs a new check. */
  list: TMissingInvoice[];
  orderIds: string[];
  found: number;
};

interface IProps {
  /** The list as loaded, oldest first */
  list: TMissingInvoice[];
  needsManualCheck: (order: TMissingInvoice) => boolean;
  disabled: boolean;
  onFinished: (summary: TBackfillSummary) => void;
}

export default function CreateInvoices({
  list,
  needsManualCheck,
  disabled,
  onFinished,
}: IProps) {
  const { t } = useTranslation();
  const [check, setCheck] = useState<TCheck | null>(null);
  const [checkStop, setCheckStop] = useState<TBackfillStop | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [summary, setSummary] = useState<TBackfillSummary | null>(null);
  // Set at once, so a double click can't start two runs
  const runningRef = useRef(false);
  const mountedRef = useRef(true);

  const isRunning = progress !== null;
  const orderIds = list
    .filter((order) => !needsManualCheck(order))
    .slice(0, MAX_ORDERS)
    .map((order) => order.orderId);
  const valid = check?.list === list ? check : null;

  // Leaving the page ends the run after the group that is on its way
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isRunning) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isRunning]);

  const checkFirst = async () => {
    setIsChecking(true);
    setCheck(null);
    setCheckStop(null);
    setSummary(null);
    try {
      const { result, stop } = await backfillInvoicesReq(orderIds, true);
      if (result) setCheck({ list, orderIds, found: result.totalFound });
      else setCheckStop(stop);
    } catch {
      setCheckStop("noAnswer");
    } finally {
      setIsChecking(false);
    }
  };

  const create = async () => {
    if (!valid || runningRef.current) return;
    runningRef.current = true;
    setProgress(0);

    const done = await runInvoiceBackfill({
      orderIds: valid.orderIds,
      send: (group) => backfillInvoicesReq(group, false),
      onProgress: setProgress,
      isCancelled: () => !mountedRef.current,
    });

    runningRef.current = false;
    if (!mountedRef.current) return;
    setProgress(null);
    setConfirmOpen(false);
    setCheck(null);
    setSummary(done);
    onFinished(done);
  };

  if (list.length === 0 && !summary) return null;

  return (
    <div className="mb-6 space-y-4 rounded-2xl bg-white p-4 shadow-md md:p-6">
      {list.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p
            className="min-w-0 basis-72 grow text-sm text-gray-600"
            aria-live="polite"
          >
            {orderIds.length === 0
              ? t("mi_all_manual")
              : valid
                ? t(valid.found ? "mi_check_found" : "mi_check_none").replace(
                    "{n}",
                    String(valid.found),
                  )
                : t("mi_check_help")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173]/5 hover:text-[#DC3173]"
              disabled={disabled || isChecking || orderIds.length === 0}
              onClick={checkFirst}
            >
              {isChecking ? (
                <Loader2 className="animate-spin" />
              ) : (
                <SearchCheck />
              )}
              {t("mi_check_first")}
            </Button>
            <Button
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
              disabled={disabled || isChecking || !valid?.found}
              onClick={() => setConfirmOpen(true)}
            >
              <FilePlus2 />
              {t("mi_create")}
            </Button>
          </div>
        </div>
      )}

      {checkStop && (
        <p role="alert" className="text-sm text-red-700">
          {t(
            checkStop === "noAnswer" ? "mi_check_failed" : STOP_TEXT[checkStop],
          )}
        </p>
      )}

      {summary && (
        <div role="status" className="space-y-3 text-sm">
          <div className="flex flex-wrap gap-x-8 gap-y-1">
            {[
              ["mi_succeeded", summary.succeeded, "text-green-700"],
              ["mi_failed", summary.failed.length, "text-red-700"],
              ["mi_skipped", summary.skipped, "text-gray-900"],
              ["mi_not_sent", summary.notSent, "text-gray-900"],
            ].map(([key, count, color]) => (
              <span key={key} className="text-gray-600">
                {t(key as string)}{" "}
                <b className={`text-base ${color}`}>{count}</b>
              </span>
            ))}
          </div>

          {summary.stop && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-900">
              <p>{t(STOP_TEXT[summary.stop])}</p>
              {summary.stop === "noAnswer" ? (
                <p className="mt-1 font-medium">{summary.unsure.join(", ")}</p>
              ) : (
                summary.stop === "refused" &&
                summary.message && <p className="mt-1">{summary.message}</p>
              )}
            </div>
          )}

          {summary.failed.length > 0 && (
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 px-4">
              {summary.failed.map(({ orderId, error }) => (
                <li key={orderId} className="py-2 wrap-break-word">
                  <b>{orderId}</b>
                  {isOutcomeUnknown(error) && (
                    <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
                      {t("mi_manual_check")}
                    </span>
                  )}
                  <span className="block text-gray-600">
                    {syncErrorText(error)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => !isRunning && setConfirmOpen(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isRunning
                ? t("mi_running")
                : t("mi_confirm_title").replace(
                    "{n}",
                    String(valid?.found ?? 0),
                  )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t(isRunning ? "mi_running_help" : "mi_confirm_text")}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {isRunning ? (
            <div
              className="flex items-center gap-3 text-sm font-medium"
              aria-live="polite"
            >
              <Loader2 className="h-5 w-5 animate-spin text-[#DC3173]" />
              {t("mi_progress")
                .replace("{done}", String(progress))
                .replace("{total}", String(valid?.orderIds.length ?? 0))}
            </div>
          ) : (
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
              <Button
                className="bg-[#DC3173] hover:bg-[#DC3173]/90"
                disabled={!valid?.found}
                onClick={create}
              >
                {t("mi_create")}
              </Button>
            </AlertDialogFooter>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
