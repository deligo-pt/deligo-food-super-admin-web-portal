"use client";

import AgentOrVendorSection from "@/components/AgentOrVendorDetails/AgentOrVendorSection";
import { useTranslation } from "@/hooks/use-translation";
import { TVendor } from "@/types/user.type";
import {
  TCommissionBasis,
  TOnboardingStep,
  TVendorRank,
} from "@/types/vendor-rank.type";
import { format } from "date-fns";
import { AlertTriangle, Award, CreditCard, FileSignature, RefreshCw } from "lucide-react";
import { useState } from "react";
import AssignRankDialog from "./AssignRankDialog";

interface IProps {
  vendor: TVendor;
  /** All ranks (inactive included) so an assigned inactive rank still resolves. */
  ranks: TVendorRank[];
}

const STEP_LABEL: Record<TOnboardingStep, string> = {
  DOCUMENT_SUBMISSION: "step_document_submission",
  PENDING_ADMIN_APPROVAL: "step_pending_admin_approval",
  PENDING_AGREEMENT_SIGNATURE: "step_pending_agreement_signature",
  COMPLETED: "step_completed",
};

const STEP_CLASS: Record<TOnboardingStep, string> = {
  DOCUMENT_SUBMISSION: "bg-gray-100 text-gray-700",
  PENDING_ADMIN_APPROVAL: "bg-amber-100 text-amber-700",
  PENDING_AGREEMENT_SIGNATURE: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
};

type TTerms = {
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  minProductDiscount: number;
};

function TermsGrid({ terms, t }: { terms: TTerms; t: (k: string) => string }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div>
        <p className="text-xs text-gray-500">{t("commission_rate_percent")}</p>
        <p className="font-semibold text-gray-900">{terms.commissionRate}%</p>
      </div>
      <div>
        <p className="text-xs text-gray-500">{t("commission_basis")}</p>
        <p className="font-semibold text-gray-900">
          {terms.commissionBasis === "AFTER_VAT" ? t("after_vat") : t("before_vat")}
        </p>
      </div>
      <div>
        <p className="text-xs text-gray-500">{t("min_product_discount_percent")}</p>
        <p className="font-semibold text-gray-900">{terms.minProductDiscount}%</p>
      </div>
    </div>
  );
}

const euro = (n?: number) => (typeof n === "number" ? `€${n.toFixed(2)}` : "—");
const day = (d?: string | null) => (d ? format(new Date(d), "dd MMM yyyy") : null);

/**
 * The POS plan chosen at the first signing (frozen). Branches choose too
 * since 17 Dec 2026; a branch with no decision signed before that and has
 * no POS device.
 */
function PosPlan({ vendor, t }: { vendor: TVendor; t: (k: string) => string }) {
  const decision = vendor.posPaymentDecision;
  const option = vendor.posPaymentOption;
  const isBranch = vendor.role === "SUB_VENDOR";
  const signed = !!vendor.agreedTerms;

  let plan: string;
  let tone = "bg-gray-100 text-gray-700";
  if (decision === "YES" && option) {
    plan =
      option === "MONTHLY_RENTAL"
        ? t("pos_opt_weekly_rental")
        : option === "TEN_INSTALLMENTS"
          ? t("pos_opt_ten_installments")
          : t("pos_opt_three_installments");
    tone = "bg-[#DC3173]/10 text-[#DC3173]";
  } else if (decision === "NO" || (isBranch && signed)) {
    plan = t("pos_opt_no");
  } else {
    plan = signed ? "—" : t("pos_not_chosen_yet");
  }

  const inst = decision === "YES" && option !== "MONTHLY_RENTAL" ? vendor.posInstallment : null;
  const rental = decision === "YES" && option === "MONTHLY_RENTAL" ? vendor.posRental : null;
  const instTotal =
    inst?.installmentCount && typeof inst.monthlyFee === "number"
      ? inst.installmentCount * inst.monthlyFee * (1 + (inst.vatRate ?? 0) / 100)
      : undefined;

  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-[#DC3173]" />
          <p className="font-semibold text-gray-900">{t("pos_plan")}</p>
          <span className="text-xs text-gray-500">· {t("pos_plan_hint")}</span>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{plan}</span>
      </div>

      {inst && (
        <div className="grid grid-cols-3 gap-3">
          <div>
            <p className="text-xs text-gray-500">{t("pos_plan_installments")}</p>
            <p className="font-semibold text-gray-900">
              {inst.installmentCount ?? "?"} × {euro(inst.monthlyFee)}
              {inst.vatRate ? ` + ${inst.vatRate}% ${t("pos_vat")}` : ""}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">{t("pos_plan_total")}</p>
            <p className="font-semibold text-gray-900">{euro(instTotal)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">{t("pos_charged_through")}</p>
            <p className="font-semibold text-gray-900">
              {day(inst.chargedThrough) ?? t("pos_not_charged_yet")}
            </p>
          </div>
        </div>
      )}

      {rental && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-500">{t("pos_rental_starts")}</p>
            <p className="font-semibold text-gray-900">
              {day(rental.startsOn) ?? t("pos_rental_starts_after_first_order")}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">{t("pos_charged_through")}</p>
            <p className="font-semibold text-gray-900">
              {day(rental.chargedThrough) ?? t("pos_not_charged_yet")}
            </p>
          </div>
        </div>
      )}

      {vendor.posPaymentDecidedAt && (
        <p className="mt-3 text-xs text-gray-500">
          {t("pos_chosen_on")}: {format(new Date(vendor.posPaymentDecidedAt), "dd MMM yyyy, hh:mm a")}
        </p>
      )}
    </div>
  );
}

const RankCode = ({ code }: { code: string }) => (
  <span className="inline-flex items-center gap-1 rounded-md bg-[#DC3173]/10 px-2 py-0.5 font-mono text-sm font-bold text-[#DC3173]">
    <Award className="h-3.5 w-3.5" />
    {code}
  </span>
);

export default function VendorRankSection({ vendor, ranks }: IProps) {
  const { t } = useTranslation();
  const [assignOpen, setAssignOpen] = useState(false);

  const assigned = ranks.find((r) => r._id === vendor.rankId);
  const signed = vendor.agreedTerms;
  const pending = vendor.hasPendingRankAgreement ? vendor.pendingAgreement : null;
  const step = vendor.onboardingStep;

  return (
    <AgentOrVendorSection
      title={t("commercial_rank")}
      icon={<Award size={20} />}
      defaultOpen
    >
      <div className="space-y-4">
        {/* Assigned rank + onboarding step + action */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm text-gray-500">{t("assigned_rank")}</p>
            {assigned ? (
              <div className="flex flex-wrap items-center gap-2">
                <RankCode code={assigned.code} />
                <span className="font-medium text-gray-900">{assigned.name}</span>
                {!assigned.isActive && (
                  <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium uppercase text-gray-600">
                    {t("inactive")}
                  </span>
                )}
              </div>
            ) : (
              <p className="font-medium text-gray-400">{t("no_rank_assigned")}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {step && (
              <div className="space-y-1">
                <p className="text-sm text-gray-500">{t("onboarding_step")}</p>
                <span
                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${STEP_CLASS[step]}`}
                >
                  {t(STEP_LABEL[step])}
                </span>
              </div>
            )}
            {!vendor.isDeleted && (
              <button
                type="button"
                onClick={() => setAssignOpen(true)}
                className="inline-flex items-center gap-2 rounded-md bg-[#DC3173] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#c81d61] sm:self-end"
              >
                <RefreshCw className="h-4 w-4" />
                {assigned ? t("change_rank") : t("assign_rank")}
              </button>
            )}
          </div>
        </div>

        {/* Re-sign pending (non-blocking) */}
        {pending && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="mb-3 flex items-start gap-2 text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  {t("resign_pending")} · <span className="font-mono">{pending.rankCode}</span>
                </p>
                <p className="text-sm">{t("resign_pending_hint")}</p>
              </div>
            </div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-amber-700">
              {t("offered_terms")}
            </p>
            <TermsGrid terms={pending} t={t} />
          </div>
        )}

        {/* Signed terms: what binds the vendor */}
        <div className="rounded-lg border border-gray-200 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSignature className="h-4 w-4 text-[#DC3173]" />
              <p className="font-semibold text-gray-900">{t("signed_terms")}</p>
              <span className="text-xs text-gray-500">· {t("signed_terms_hint")}</span>
            </div>
            {signed && <RankCode code={signed.rankCode} />}
          </div>
          {signed ? (
            <>
              <TermsGrid terms={signed} t={t} />
              {signed.effectiveAt && (
                <p className="mt-3 text-xs text-gray-500">
                  {t("effective_from")}:{" "}
                  {format(new Date(signed.effectiveAt), "dd MMM yyyy, hh:mm a")}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-gray-400">{t("not_signed_yet")}</p>
          )}
        </div>

        <PosPlan vendor={vendor} t={t} />
      </div>

      <AssignRankDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        vendor={vendor}
        ranks={ranks}
      />
    </AgentOrVendorSection>
  );
}
