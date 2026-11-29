"use client";

/**
 * Phone / Mobile on the vendor and fleet manager details pages (plan.md
 * Phase 5, 29 Nov 2026): the number, its Verified / Not verified / Pending
 * admin verification tag and, for an unverified Portuguese landline, a Verify
 * button.
 *
 * Landlines can't get SMS codes, so an admin calls the number and confirms it
 * here. The window sends the exact number shown when it was opened (the API
 * refuses it if the saved number has changed since), never a fresh copy.
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BadgeCheck, Clock, Loader2, PhoneCall, ShieldAlert } from "lucide-react";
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
import { verifyContactNumberReq, type TContactOwner } from "@/services/dashboard/contact-number/verify-contact-number.service";
import { formatPtPhone, isPtLandline, normalizePtPhone } from "@/utils/ptPhone";

type TFailure = {
  statusCode?: number;
  message?: string;
  data?: { errorKey?: string; errorSources?: { message?: string }[] } | null;
};

/** What went wrong, in plain words, and whether a reload would fix it. */
function verifyError(result: TFailure, t: (key: string) => string): { text: string; reload: boolean } {
  const key = result?.data?.errorKey ?? "";
  if (key.endsWith("CONTACT_NUMBER_CHANGED") || key.endsWith("CONTACT_NUMBER_MISMATCH"))
    return { text: t("verify_phone_err_changed"), reload: true };
  if (key.endsWith("CONTACT_NUMBER_MISSING")) return { text: t("verify_phone_err_missing"), reload: true };
  if (key.endsWith("CONTACT_NUMBER_ALREADY_IN_USE")) return { text: t("phone_err_in_use"), reload: false };
  if (key.endsWith("CONTACT_NUMBER_UPDATE_IN_PROGRESS")) return { text: t("phone_err_in_progress"), reload: false };
  if (key === "ADMIN_ACTION_PERMISSION_DENIED" || result?.statusCode === 403)
    return { text: t("verify_phone_err_permission"), reload: false };
  if (key === "USER_NOT_FOUND" || key === "NOT_FOUND_MESSAGE" || result?.statusCode === 404)
    return { text: t("verify_phone_err_not_found"), reload: true };
  // Not a landline / field missing: 400 with no errorKey, the reason is in errorSources.
  return {
    text: result?.data?.errorSources?.[0]?.message || result?.message || t("verify_phone_err_generic"),
    reload: false,
  };
}

export function ContactNumberBadge({ number, verified }: { number?: string; verified?: boolean }) {
  const { t } = useTranslation();
  if (!number) return null;
  if (verified) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-200">
        <BadgeCheck className="h-3.5 w-3.5" />
        {t("phone_verified")}
      </span>
    );
  }
  const landline = isPtLandline(number);
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
      {landline ? <Clock className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
      {t(landline ? "phone_pending_admin" : "phone_not_verified")}
    </span>
  );
}

interface IProps {
  owner: TContactOwner;
  userId: string;
  number?: string;
  verified?: boolean;
  /** Business or person name, for the "confirm it's …" line. */
  name?: string;
  /** SUPER_ADMIN, or the CAN_MANAGE_VENDORS / CAN_MANAGE_FLEET permission. */
  canVerify: boolean;
}

export default function ContactNumberVerify({ owner, userId, number, verified, name, canVerify }: IProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const showVerify = canVerify && Boolean(number) && !verified && isPtLandline(number);

  return (
    <div data-testid="contact-number">
      <p className="text-sm text-gray-500">{t("phone_mobile")}</p>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {number ? (
          <a href={`tel:${normalizePtPhone(number)}`} className="font-medium hover:text-[#DC3173]">
            {formatPtPhone(number)}
          </a>
        ) : (
          <span className="font-medium">N/A</span>
        )}
        <ContactNumberBadge number={number} verified={verified} />
      </div>
      {showVerify && (
        <Button
          type="button"
          size="sm"
          onClick={() => setOpen(true)}
          className="mt-2 h-8 gap-1.5 bg-[#DC3173] text-white hover:bg-[#c02a64]"
        >
          <PhoneCall className="h-3.5 w-3.5" />
          {t("verify_phone_button")}
        </Button>
      )}
      {open && number && (
        <VerifyDialog
          owner={owner}
          userId={userId}
          // Captured now: exactly what the admin sees and calls.
          shownNumber={normalizePtPhone(number)}
          name={name}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function VerifyDialog({
  owner,
  userId,
  shownNumber,
  name,
  onClose,
}: {
  owner: TContactOwner;
  userId: string;
  shownNumber: string;
  name?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [called, setCalled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ text: string; reload: boolean } | null>(null);
  const pretty = formatPtPhone(shownNumber);
  // Names are sometimes saved with stray spaces ("Tasco Restaurants ").
  const who = name?.trim() || t("verify_phone_this_account");

  const verify = async () => {
    setBusy(true);
    setError(null);
    const result = (await verifyContactNumberReq(owner, userId, shownNumber)) as TFailure & { success: boolean };
    setBusy(false);
    if (!result?.success) {
      setError(verifyError(result, t));
      return;
    }
    toast.success(t("verify_phone_done").replace("{number}", pretty));
    onClose();
    router.refresh();
  };

  return (
    <Dialog open onOpenChange={(value) => !value && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("verify_phone_title")}</DialogTitle>
          <DialogDescription>{t("verify_phone_desc")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <a
            href={`tel:${shownNumber}`}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#DC3173]/30 bg-[#DC3173]/5 px-4 py-3 text-lg font-semibold text-[#DC3173] hover:bg-[#DC3173]/10"
          >
            <PhoneCall className="h-5 w-5" />
            {pretty}
          </a>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-gray-600">
            <li>{t("verify_phone_step_call")}</li>
            <li>{t("verify_phone_step_confirm").replace("{name}", who)}</li>
          </ol>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-gray-200 p-3 text-sm text-gray-700 hover:bg-gray-50">
            <input
              type="checkbox"
              checked={called}
              onChange={(e) => setCalled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#DC3173]"
            />
            <span>{t("verify_phone_confirm_check").replace("{name}", who)}</span>
          </label>
          {error && (
            <div role="alert" data-testid="verify-phone-error" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error.text}
              {error.reload && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.refresh();
                  }}
                  className="ml-2 font-semibold underline"
                >
                  {t("verify_phone_reload")}
                </button>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={!called || busy}
            onClick={verify}
            className="bg-[#DC3173] text-white hover:bg-[#c02a64]"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("verify_phone_submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
