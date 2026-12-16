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
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";
import { waivePosChargeReq } from "@/services/dashboard/pos-rental/pos-rental.service";
import { TPosCharge } from "@/types/vendor-rank.type";
import { AlertTriangle, BadgeX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { euro, outstandingOf, vendorOf } from "./pos-charge.utils";

const MAX_REASON = 500;

interface IProps {
  charge: TPosCharge | null;
  periodLabel: (c: TPosCharge) => string;
  typeLabel: (c: TPosCharge) => string;
  onOpenChange: (open: boolean) => void;
}

export default function WaivePosChargeDialog({ charge, periodLabel, typeLabel, onOpenChange }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [forId, setForId] = useState<string | null>(null);

  // Fresh form each time a different charge is opened.
  if (charge && charge._id !== forId) {
    setForId(charge._id);
    setReason("");
    setTouched(false);
  }

  const trimmed = reason.trim();
  const error = !trimmed
    ? t("waive_reason_required")
    : trimmed.length > MAX_REASON
      ? t("waive_reason_too_long")
      : "";

  const close = () => {
    if (!saving) onOpenChange(false);
  };

  const submit = async () => {
    setTouched(true);
    if (!charge || error || saving) return;
    setSaving(true);
    const toastId = toast.loading(t("loading"));
    const result = await waivePosChargeReq(charge._id, trimmed);
    setSaving(false);
    if (result?.success) {
      toast.success(t("charge_waived"), { id: toastId });
      onOpenChange(false);
      router.refresh();
      return;
    }
    toast.error(result?.message || t("something_went_wrong"), { id: toastId });
  };

  if (!charge) return null;
  const v = vendorOf(charge);
  const outstanding = outstandingOf(charge);

  return (
    <Dialog open={!!charge} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6 text-[#DC3173]">
            <BadgeX className="h-5 w-5" />
            {t("waive_charge")}
          </DialogTitle>
          <DialogDescription>{t("waive_reason_hint")}</DialogDescription>
        </DialogHeader>

        <dl className="divide-y rounded-lg border text-sm">
          {[
            [t("vendor"), v.business || v.owner || v.userId],
            [t("charge_type"), typeLabel(charge)],
            [t("week_or_month"), periodLabel(charge)],
            [t("total"), euro(charge.totalAmount)],
            [t("collected_amount"), euro(charge.collectedAmount)],
          ].map(([k, val]) => (
            <div key={k} className="flex justify-between gap-4 px-3 py-2">
              <dt className="text-gray-500">{k}</dt>
              <dd className="text-right font-medium text-gray-900">{val}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-4 bg-[#DC3173]/5 px-3 py-2">
            <dt className="font-medium text-gray-700">{t("pos_amount_to_waive")}</dt>
            <dd className="font-semibold text-[#DC3173]">{euro(outstanding)}</dd>
          </div>
        </dl>

        <div className="grid gap-1.5">
          <Label htmlFor="waive-reason">
            {t("waive_reason")} <span className="text-red-600">*</span>
          </Label>
          <Textarea
            id="waive-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t("waive_reason_placeholder")}
            maxLength={MAX_REASON + 50}
            rows={3}
            className="focus-visible:ring-[#DC3173] focus-visible:border-[#DC3173]"
          />
          <div className="flex justify-between text-xs">
            <span className="text-red-600">{touched ? error : ""}</span>
            <span className={trimmed.length > MAX_REASON ? "text-red-600" : "text-gray-400"}>
              {trimmed.length} / {MAX_REASON}
            </span>
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {t("waive_cannot_undo")}
        </p>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close} disabled={saving}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={saving}
            className="bg-[#DC3173] text-white hover:bg-[#c81d61]"
          >
            {saving ? t("saving") : t("waive")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
