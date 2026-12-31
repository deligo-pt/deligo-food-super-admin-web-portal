"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTranslation } from "@/hooks/use-translation";
import {
  approveOrRejectReq,
  blockUnblockUser,
} from "@/services/auth/approve-or-reject.service";
import { getVendorRanksReq } from "@/services/dashboard/vendor-rank/vendor-rank.service";
import { TVendorRank } from "@/types/vendor-rank.type";
import { cn } from "@/lib/utils";
import { getRankErrorKey, getRankErrorMessage } from "@/utils/vendor-rank.error";
import { Award, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/** Vendors and branches need a rank to be approved (guide section 3.4). */
export type TApproveRankInfo = {
  role?: string;
  /** Already assigned rank; then choosing one is optional. */
  currentRankId?: string | null;
};

const RANKED_ROLES = new Set(["VENDOR", "SUB_VENDOR"]);

interface IProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  status: "APPROVED" | "REJECTED" | "BLOCKED" | "UNBLOCKED";
  userName: string;
  branchName?: string;
  userId: string;
  rankInfo?: TApproveRankInfo;
}

export default function ApproveOrRejectModal({
  open,
  onOpenChange,
  status,
  userName,
  branchName,
  userId,
  rankInfo,
}: IProps) {
  const { t } = useTranslation();
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const needsRank =
    open && status === "APPROVED" && RANKED_ROLES.has(rankInfo?.role ?? "");
  const currentRankId = rankInfo?.currentRankId || "";
  // Results are tagged with the vendor they were loaded for, so a stale list
  // from a previous dialog is never shown as this one's.
  const loadKey = needsRank ? `${userId}|${currentRankId}` : "";
  const [loaded, setLoaded] = useState<{ key: string; ok: boolean; ranks: TVendorRank[] } | null>(null);
  const [picked, setPicked] = useState<{ key: string; rankId: string } | null>(null);
  const [rankError, setRankError] = useState("");

  // Load active ranks each time the approve dialog opens for a vendor or branch.
  useEffect(() => {
    if (!loadKey) return;
    let cancelled = false;
    getVendorRanksReq({ isActive: true, limit: 100 }).then((result) => {
      if (cancelled) return;
      const list = result?.success
        ? ((result.data as TVendorRank[] | null) ?? []).filter((r) => r.isActive)
        : [];
      setLoaded({ key: loadKey, ok: !!result?.success, ranks: list });
    });
    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const ranksState: "idle" | "loading" | "ready" | "error" = !needsRank
    ? "idle"
    : loaded?.key !== loadKey
      ? "loading"
      : loaded.ok
        ? "ready"
        : "error";
  const ranks = ranksState === "ready" ? (loaded?.ranks ?? []) : [];
  // Pre-select the assigned rank when it is one of the active ones.
  const selectedRankId =
    picked?.key === loadKey
      ? picked.rankId
      : ranks.some((r) => r._id === currentRankId)
        ? currentRankId
        : "";
  const rankMissing = needsRank && !selectedRankId && !currentRankId;
  // Nothing to choose from (or still loading) and no rank assigned yet.
  const approveBlocked =
    needsRank &&
    !currentRankId &&
    (ranksState !== "ready" || ranks.length === 0);

  // unmount completely when closed / no data
  if (!open || !userId || !status) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (rankMissing) {
      setRankError(t("rank_required_for_approval"));
      return;
    }

    setIsSubmitting(true);

    const isBlockAction = status === "BLOCKED" || status === "UNBLOCKED";

    const toastId = toast.loading(
      status === "APPROVED"
        ? "Approving..."
        : status === "REJECTED"
          ? "Rejecting..."
          : status === "BLOCKED"
            ? "Blocking..."
            : "Unblocking..."
    );

    try {
      let result;

      if (isBlockAction) {
        result = await blockUnblockUser(userId, {
          expectedAction: status === "BLOCKED" ? "BLOCK" : "UNBLOCK",
          remarks: remarks.trim() || undefined,
        });
      } else {
        result = await approveOrRejectReq(userId, {
          status,
          remarks,
          ...(needsRank && selectedRankId && { rankId: selectedRankId }),
        });
      }

      if (result?.success) {
        setRemarks("");
        toast.success(
          result.message ||
          (status === "APPROVED"
            ? "Approved successfully!"
            : status === "REJECTED"
              ? "Rejected successfully!"
              : status === "BLOCKED"
                ? "Blocked successfully!"
                : "Unblocked successfully!"),
          { id: toastId }
        );

        onOpenChange(false);
        router.refresh();
        return;
      }

      if (getRankErrorKey(result)) {
        toast.error(getRankErrorMessage(result, t, t("something_went_wrong")), {
          id: toastId,
        });
      } else if (result?.data?.errorSources?.length) {
        result.data.errorSources.forEach(
          (err: { path: string; message: string }) =>
            toast.error(err.message, { id: toastId })
        );
      } else {
        toast.error(
          result?.message ||
          (status === "APPROVED"
            ? "Approving failed"
            : status === "REJECTED"
              ? "Rejecting failed"
              : status === "BLOCKED"
                ? "Blocking failed"
                : "Unblocking failed"),
          { id: toastId }
        );
      }
    } catch (error) {
      console.error(error);
      toast.error("An unexpected error occurred", { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      open={true}
      onOpenChange={(next) => {
        if (!next) {
          setRankError("");
          onOpenChange(false);
        }
      }}
    >
      <DialogContent className={needsRank ? "sm:max-w-lg" : "sm:max-w-106.25"}>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="pr-6 leading-snug">
              {status === "APPROVED" && t("approve")}
              {status === "REJECTED" && t("reject")}
              {status === "BLOCKED" && t("block")}
              {status === "UNBLOCKED" && t("unblock")}
              {userName ? ` - ${branchName ? `${branchName} (${userName})` : userName}` : ""}
            </DialogTitle>
            <DialogDescription>
              {status === "APPROVED"
                ? t("are_you_sure_want_approve")
                : `${t("let_them_know_why_you_are")} `}
              {status === "REJECTED" && t("rejecting")}
              {status === "BLOCKED" && t("blocking")}
              {status === "UNBLOCKED" && t("unblocking")}
            </DialogDescription>
          </DialogHeader>

          {needsRank && (
            <div className="grid gap-2">
              <Label id="approve-rank-label">{t("rank")}</Label>

              {ranksState === "loading" && (
                <div className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm text-gray-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#DC3173]" />
                  {t("loading")}
                </div>
              )}

              {ranksState === "error" && (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {t("something_went_wrong")}
                </p>
              )}

              {ranksState === "ready" && ranks.length === 0 && (
                <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {t("no_active_ranks")}{" "}
                  <Link
                    href="/admin/vendor-ranks"
                    className="font-medium text-[#DC3173] underline underline-offset-2"
                  >
                    {t("vendor_ranks")}
                  </Link>
                </p>
              )}

              {ranksState === "ready" && ranks.length > 0 && (
                <div
                  role="radiogroup"
                  aria-labelledby="approve-rank-label"
                  aria-invalid={!!rankError}
                  className="-m-1 grid max-h-[45vh] gap-2 overflow-y-auto p-1"
                >
                  {ranks.map((r) => (
                    <label
                      key={r._id}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                        "has-focus-visible:ring-2 has-focus-visible:ring-[#DC3173]/40",
                        r._id === selectedRankId
                          ? "border-[#DC3173] bg-pink-50/60"
                          : "border-gray-200 hover:bg-gray-50",
                      )}
                    >
                      <input
                        type="radio"
                        name="approve-rank"
                        value={r._id}
                        checked={r._id === selectedRankId}
                        onChange={() => {
                          setPicked({ key: loadKey, rankId: r._id });
                          setRankError("");
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#DC3173] outline-none"
                      />
                      <span className="grid min-w-0 flex-1 gap-2">
                        <span className="text-sm wrap-break-word">
                          <span className="font-mono font-semibold">{r.code}</span>{" "}
                          <span className="text-gray-600">{r.name}</span>
                        </span>
                        <span className="grid gap-1 text-xs sm:grid-cols-3 sm:gap-2">
                          {[
                            [t("rank_commission"), `${r.commissionRate}%`],
                            [
                              t("commission_basis"),
                              t(r.commissionBasis === "AFTER_VAT" ? "after_vat" : "before_vat"),
                            ],
                            [t("rank_min_product_discount"), `${r.minProductDiscount}%`],
                          ].map(([label, value]) => (
                            <span key={label} className="flex items-baseline justify-between gap-2 sm:flex-col sm:justify-start sm:gap-0.5">
                              <span className="text-gray-500">{label}</span>
                              <span className="text-sm font-semibold text-gray-900">{value}</span>
                            </span>
                          ))}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}

              {rankError ? (
                <p className="text-xs text-red-600">{rankError}</p>
              ) : (
                <p className="flex items-start gap-1.5 text-xs text-gray-500">
                  <Award className="mt-px h-3.5 w-3.5 shrink-0 text-[#DC3173]" />
                  {t("approve_rank_hint")}
                </p>
              )}
            </div>
          )}

          {status !== "APPROVED" && (
            <div className="grid gap-3">
              <Label htmlFor="remarks">{t("remarks")}</Label>
              <Input
                id="remarks"
                name="remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>
                {t("cancel")}
              </Button>
            </DialogClose>

            {status === "APPROVED" && (
              <Button
                type="submit"
                disabled={isSubmitting || approveBlocked}
                className="bg-green-600 hover:bg-green-500"
              >
                {t("approve")}
              </Button>
            )}
            {status === "REJECTED" && (
              <Button type="submit" disabled={isSubmitting} variant="destructive">
                {t("reject")}
              </Button>
            )}
            {status === "BLOCKED" && (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-yellow-500 hover:bg-yellow-600"
              >
                {t("block")}
              </Button>
            )}
            {status === "UNBLOCKED" && (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#DC3173] hover:bg-[#DC3173]/90"
              >
                {t("unblock")}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}