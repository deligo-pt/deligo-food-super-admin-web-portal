"use client";

// Global settings → "Vendor Ranks & POS" tab
// (FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md section 3.3).
// Both switches change every vendor and branch at once, so this tab saves on
// its own, after a confirmation, and sends only its own keys (partial PATCH).

import SettingsCard from "@/components/Dashboard/Settings/GlobalSettings/SettingsCard";
import SettingsInput from "@/components/Dashboard/Settings/GlobalSettings/SettingsInput";
import SettingsToggle from "@/components/Dashboard/Settings/GlobalSettings/SettingsToggle";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useTranslation } from "@/hooks/use-translation";
import { updateGlobalSettingsReq } from "@/services/dashboard/global-settings/global-settings.service";
import { TGlobalSettings } from "@/types/global-settings.type";
import { TPosRentalSettings } from "@/types/vendor-rank.type";
import { format } from "date-fns";
import { AlertTriangle, BadgePercent, CreditCard, Info, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

// Server defaults when a value was never saved.
const POS_DEFAULTS = {
  weeklyFee: 2.5,
  vatRate: 23,
  installmentCount: 10,
  monthlyInstallmentFee: 15,
  installmentVatRate: 0,
};

type TPosForm = {
  isEnabled: boolean;
  weeklyFee: string;
  vatRate: string;
  installmentCount: string;
  monthlyInstallmentFee: string;
  installmentVatRate: string;
};

const toPosForm = (pos?: TPosRentalSettings): TPosForm => ({
  isEnabled: pos?.isEnabled ?? false,
  weeklyFee: String(pos?.weeklyFee ?? POS_DEFAULTS.weeklyFee),
  vatRate: String(pos?.vatRate ?? POS_DEFAULTS.vatRate),
  installmentCount: String(pos?.installmentCount ?? POS_DEFAULTS.installmentCount),
  monthlyInstallmentFee: String(pos?.monthlyInstallmentFee ?? POS_DEFAULTS.monthlyInstallmentFee),
  installmentVatRate: String(pos?.installmentVatRate ?? POS_DEFAULTS.installmentVatRate),
});

const euro = (n: number) => `€${n.toFixed(2)}`;
const withVat = (amount: number, vat: number) => Math.round(amount * (1 + vat / 100) * 100) / 100;

/** Field errors for the POS block; empty object = valid. */
function validatePos(f: TPosForm, t: (k: string) => string) {
  const errors: Partial<Record<keyof TPosForm, string>> = {};
  const num = (v: string) => (v.trim() === "" ? NaN : Number(v));
  const weekly = num(f.weeklyFee);
  if (!Number.isFinite(weekly) || weekly < 0) errors.weeklyFee = t("pos_err_amount_zero_or_more");
  const vat = num(f.vatRate);
  if (!Number.isFinite(vat) || vat < 0 || vat > 100) errors.vatRate = t("pos_err_vat_range");
  const count = num(f.installmentCount);
  if (!Number.isInteger(count) || count < 1 || count > 60) errors.installmentCount = t("pos_err_installment_count");
  const monthly = num(f.monthlyInstallmentFee);
  if (!Number.isFinite(monthly) || monthly <= 0) errors.monthlyInstallmentFee = t("pos_err_amount_above_zero");
  const iVat = num(f.installmentVatRate);
  if (!Number.isFinite(iVat) || iVat < 0 || iVat > 100) errors.installmentVatRate = t("pos_err_vat_range");
  return errors;
}

type TPending =
  | { kind: "min"; value: boolean }
  | { kind: "pos"; body: TPosRentalSettings; summary: [string, string][] };

export default function VendorRanksPosSettings({ settings }: { settings: TGlobalSettings }) {
  const { t } = useTranslation();
  const router = useRouter();
  const canSave = !!settings?._id;

  // Saved values (updated after each successful save, before the page refreshes).
  const [savedMin, setSavedMin] = useState(settings?.isMinProductDiscountEnabled ?? false);
  const [savedPos, setSavedPos] = useState<TPosForm>(() => toPosForm(settings?.posRental));

  const [minEnabled, setMinEnabled] = useState(savedMin);
  const [pos, setPos] = useState<TPosForm>(savedPos);
  const [posErrors, setPosErrors] = useState<Partial<Record<keyof TPosForm, string>>>({});
  const [pending, setPending] = useState<TPending | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const minChanged = minEnabled !== savedMin;
  const posChangedKeys = (Object.keys(pos) as (keyof TPosForm)[]).filter(
    (k) => String(pos[k]) !== String(savedPos[k]),
  );

  const setPosField = (key: keyof TPosForm, value: string | boolean) => {
    setPos((p) => ({ ...p, [key]: value }));
    setPosErrors((e) => ({ ...e, [key]: undefined }));
  };

  const askSaveMin = () => setPending({ kind: "min", value: minEnabled });

  const askSavePos = () => {
    const errors = validatePos(pos, t);
    setPosErrors(errors);
    if (Object.keys(errors).length) {
      toast.error(Object.values(errors)[0]);
      return;
    }
    // Only the changed keys; the server keeps the rest.
    const body: TPosRentalSettings = {};
    for (const k of posChangedKeys) {
      if (k === "isEnabled") body.isEnabled = pos.isEnabled;
      else body[k] = Number(pos[k]);
    }
    const summary: [string, string][] = [
      [t("pos_rental_enabled"), pos.isEnabled ? t("pos_on") : t("pos_off")],
      [t("pos_weekly_rental_plan"), `${euro(Number(pos.weeklyFee))} + ${pos.vatRate}% ${t("pos_vat")}`],
      [
        t("pos_installment_plan"),
        `${pos.installmentCount} × ${euro(Number(pos.monthlyInstallmentFee))} + ${pos.installmentVatRate}% ${t("pos_vat")}`,
      ],
    ];
    setPending({ kind: "pos", body, summary });
  };

  const confirmSave = async () => {
    if (!pending) return;
    setIsSaving(true);
    const toastId = toast.loading(t("saving"));
    const body: Partial<TGlobalSettings> =
      pending.kind === "min"
        ? { isMinProductDiscountEnabled: pending.value }
        : { posRental: pending.body };
    const result = await updateGlobalSettingsReq(body);
    setIsSaving(false);

    if (result?.success) {
      toast.success(t("saved"), { id: toastId });
      if (pending.kind === "min") setSavedMin(pending.value);
      else setSavedPos(pos);
      setPending(null);
      router.refresh();
      return;
    }
    const sources = (result?.data as { errorSources?: { message?: string }[] } | null)?.errorSources;
    toast.error(sources?.[0]?.message || result?.message || t("something_went_wrong"), { id: toastId });
  };

  const weeklyTotal = withVat(Number(pos.weeklyFee) || 0, Number(pos.vatRate) || 0);
  const installmentTotal = withVat(
    Number(pos.monthlyInstallmentFee) || 0,
    Number(pos.installmentVatRate) || 0,
  );
  const planTotal = installmentTotal * (Number(pos.installmentCount) || 0);
  const enabledAt = settings?.posRental?.enabledAt;

  const renderSave = (onClick: () => void, disabled: boolean) => (
    <div className="flex justify-end pt-1">
      <Button
        type="button"
        onClick={onClick}
        disabled={disabled || isSaving || !canSave}
        className="gap-2 bg-[#DC3173] hover:bg-[#DC3173]/90"
      >
        <Save size={16} />
        {t("save_changes")}
      </Button>
    </div>
  );

  return (
    // This tab sits inside the page's big settings <form>: Enter must not save that form.
    <div
      className="space-y-6"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
      }}
    >
      {!canSave && (
        <p className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          {t("settings_not_created_yet")}
        </p>
      )}

      {/* Minimum product discount */}
      <SettingsCard
        title={t("min_discount_card_title")}
        description={t("min_discount_card_desc")}
        icon={BadgePercent}
        delay={0}
      >
        <SettingsToggle
          label={t("min_product_discount_switch")}
          description={t("min_product_discount_switch_hint")}
          checked={minEnabled}
          onChange={setMinEnabled}
        />
        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t("min_product_discount_switch_warning")}</p>
        </div>
        {renderSave(askSaveMin, !minChanged)}
      </SettingsCard>

      {/* POS rental */}
      <SettingsCard
        title={t("pos_rental")}
        description={t("pos_rental_desc")}
        icon={CreditCard}
        delay={0.1}
      >
        <SettingsToggle
          label={t("pos_rental_enabled")}
          description={t("pos_rental_hint")}
          checked={pos.isEnabled}
          onChange={(v) => setPosField("isEnabled", v)}
        />
        {enabledAt && (
          <p className="-mt-3 text-xs text-gray-500">
            {t("enabled_at")}: {format(new Date(enabledAt), "dd MMM yyyy, hh:mm a")}
          </p>
        )}

        <div>
          <p className="mb-3 text-sm font-semibold text-gray-900">{t("pos_weekly_rental_plan")}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <SettingsInput
                label={t("weekly_fee")}
                type="number"
                min={0}
                step="0.01"
                suffix="€"
                value={pos.weeklyFee}
                onChange={(e) => setPosField("weeklyFee", e.target.value)}
                error={posErrors.weeklyFee}
              />
              {posErrors.weeklyFee && <p className="mt-1 text-xs text-red-600">{posErrors.weeklyFee}</p>}
            </div>
            <div>
              <SettingsInput
                label={t("vat_rate")}
                type="number"
                min={0}
                max={100}
                step="0.01"
                suffix="%"
                value={pos.vatRate}
                onChange={(e) => setPosField("vatRate", e.target.value)}
                error={posErrors.vatRate}
              />
              {posErrors.vatRate && <p className="mt-1 text-xs text-red-600">{posErrors.vatRate}</p>}
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            {t("pos_weekly_total")}: <span className="font-semibold text-gray-900">{euro(weeklyTotal)}</span>
          </p>
        </div>

        <div>
          <p className="mb-3 text-sm font-semibold text-gray-900">{t("pos_installment_plan")}</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <SettingsInput
                label={t("installment_count")}
                type="number"
                min={1}
                max={60}
                step="1"
                value={pos.installmentCount}
                onChange={(e) => setPosField("installmentCount", e.target.value)}
                error={posErrors.installmentCount}
              />
              {posErrors.installmentCount && (
                <p className="mt-1 text-xs text-red-600">{posErrors.installmentCount}</p>
              )}
            </div>
            <div>
              <SettingsInput
                label={t("monthly_installment_fee")}
                type="number"
                min={0}
                step="0.01"
                suffix="€"
                value={pos.monthlyInstallmentFee}
                onChange={(e) => setPosField("monthlyInstallmentFee", e.target.value)}
                error={posErrors.monthlyInstallmentFee}
              />
              {posErrors.monthlyInstallmentFee && (
                <p className="mt-1 text-xs text-red-600">{posErrors.monthlyInstallmentFee}</p>
              )}
            </div>
            <div>
              <SettingsInput
                label={t("installment_vat_rate")}
                type="number"
                min={0}
                max={100}
                step="0.01"
                suffix="%"
                value={pos.installmentVatRate}
                onChange={(e) => setPosField("installmentVatRate", e.target.value)}
                error={posErrors.installmentVatRate}
              />
              {posErrors.installmentVatRate && (
                <p className="mt-1 text-xs text-red-600">{posErrors.installmentVatRate}</p>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            {t("pos_installment_total")}:{" "}
            <span className="font-semibold text-gray-900">
              {pos.installmentCount} × {euro(installmentTotal)} = {euro(planTotal)}
            </span>
          </p>
        </div>

        <div className="flex gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{t("pos_plans_frozen_note")}</p>
        </div>

        {renderSave(askSavePos, posChangedKeys.length === 0)}
      </SettingsCard>

      {/* Confirmation */}
      <Dialog open={!!pending} onOpenChange={(open) => !open && !isSaving && setPending(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 pr-6 text-[#DC3173]">
              <AlertTriangle size={20} />
              {pending?.kind === "min"
                ? pending.value
                  ? t("confirm_min_discount_on_title")
                  : t("confirm_min_discount_off_title")
                : t("confirm_pos_title")}
            </DialogTitle>
            <DialogDescription>
              {pending?.kind === "min"
                ? pending.value
                  ? t("confirm_min_discount_on_desc")
                  : t("confirm_min_discount_off_desc")
                : pos.isEnabled
                  ? t("confirm_pos_on_desc")
                  : t("confirm_pos_off_desc")}
            </DialogDescription>
          </DialogHeader>

          {pending?.kind === "pos" && (
            <dl className="divide-y rounded-lg border text-sm">
              {pending.summary.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 px-3 py-2">
                  <dt className="text-gray-500">{label}</dt>
                  <dd className="text-right font-semibold text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {t("applies_to_all_vendors_now")}
          </p>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setPending(null)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={isSaving}
              onClick={confirmSave}
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
            >
              {isSaving ? t("saving") : t("confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
