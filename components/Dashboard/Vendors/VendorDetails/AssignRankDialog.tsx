"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import { assignVendorRankReq } from "@/services/dashboard/vendor-rank/vendor-rank.service";
import { TVendor } from "@/types/user.type";
import { TAssignRankResult, TVendorRank } from "@/types/vendor-rank.type";
import { getRankErrorMessage } from "@/utils/vendor-rank.error";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface IProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor: TVendor;
  ranks: TVendorRank[];
}

const ACTION_MESSAGE = {
  ISSUED: "rank_action_issued",
  RESTORED: "rank_action_restored",
  UNCHANGED: "rank_action_unchanged",
} as const;

export default function AssignRankDialog({ open, onOpenChange, vendor, ranks }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [rankId, setRankId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Only active ranks can be assigned; the current one is not offered again.
  const options = ranks.filter((r) => r.isActive && r._id !== vendor.rankId);
  const selected = options.find((r) => r._id === rankId);
  const isBranch = vendor.role === "SUB_VENDOR";
  // Blocked-after-approval vendors also get a new agreement (guide 3.4).
  const isApproved = vendor.status === "APPROVED" || !!vendor.agreedTerms;
  const name = isBranch
    ? vendor.businessDetails?.branchName || vendor.businessDetails?.businessName
    : vendor.businessDetails?.businessName ||
      [vendor.name?.firstName, vendor.name?.lastName].filter(Boolean).join(" ");

  const close = () => {
    if (isSubmitting) return;
    setRankId("");
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rankId || isSubmitting) return;
    setIsSubmitting(true);
    const toastId = toast.loading(t("loading"));
    const result = await assignVendorRankReq(vendor.userId, rankId);
    setIsSubmitting(false);

    if (result?.success) {
      const action = (result.data as TAssignRankResult | null)?.agreement?.action;
      toast.success(action ? t(ACTION_MESSAGE[action]) : t("rank_assigned"), {
        id: toastId,
      });
      setRankId("");
      onOpenChange(false);
      router.refresh();
      return;
    }
    toast.error(getRankErrorMessage(result, t, t("something_went_wrong")), {
      id: toastId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="pr-6 leading-snug">
              {vendor.rankId ? t("change_rank") : t("assign_rank")}
              {name ? ` - ${name}` : ""}
            </DialogTitle>
            <DialogDescription>
              {isApproved ? t("assign_rank_approved_hint") : t("assign_rank_not_approved_hint")}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="assign-rank">{t("rank")}</Label>
            {options.length === 0 ? (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {vendor.rankId && ranks.some((r) => r.isActive)
                  ? t("no_other_active_ranks")
                  : t("no_active_ranks")}{" "}
                <Link
                  href="/admin/vendor-ranks"
                  className="font-medium text-[#DC3173] underline underline-offset-2"
                >
                  {t("vendor_ranks")}
                </Link>
              </p>
            ) : (
              <Select value={rankId} onValueChange={setRankId}>
                <SelectTrigger
                  id="assign-rank"
                  className="w-full focus:ring-[#DC3173] focus:border-[#DC3173]"
                >
                  <SelectValue placeholder={t("select_rank")} />
                </SelectTrigger>
                <SelectContent>
                  {options.map((r) => (
                    <SelectItem key={r._id} value={r._id}>
                      <span className="font-mono font-semibold">{r.code}</span>
                      <span className="text-gray-600">{r.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {selected && (
              <div className="grid grid-cols-3 gap-2 rounded-lg border border-pink-100 bg-pink-50/60 p-3 text-xs">
                <div>
                  <p className="text-gray-500">{t("commission_rate_percent")}</p>
                  <p className="text-sm font-semibold text-gray-900">{selected.commissionRate}%</p>
                </div>
                <div>
                  <p className="text-gray-500">{t("commission_basis")}</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {selected.commissionBasis === "AFTER_VAT" ? t("after_vat") : t("before_vat")}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">{t("min_product_discount_percent")}</p>
                  <p className="text-sm font-semibold text-gray-900">{selected.minProductDiscount}%</p>
                </div>
              </div>
            )}
          </div>

          {!isBranch && (
            <p className="text-xs text-gray-500">{t("rank_branch_note")}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={close}>
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={!rankId || isSubmitting}
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
            >
              {vendor.rankId ? t("change_rank") : t("assign_rank")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
