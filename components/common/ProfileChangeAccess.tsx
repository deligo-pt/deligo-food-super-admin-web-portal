"use client";

/**
 * Vendor / Fleet Manager details → "Allow changes" (2 Dec 2026).
 *
 * An approved (or submitted) profile is locked: the vendor or fleet manager
 * can't edit it and is told to contact support. When they ask, the admin
 * opens the fields/documents they need here. The API sends them an email +
 * push, they edit those items, then confirm, which locks the profile again.
 *
 * API: PATCH /auth/:userId/request-corrections
 * (Postman: Deligo Server > Corrections Request > 1. Admin - Raise Correction Request)
 */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { LockOpen, Loader2 } from "lucide-react";
import ActionButton from "@/components/AgentOrVendorDetails/AgentOrVendorActionButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";
import { requestCorrectionsReq } from "@/services/auth/correction-request.service";
import type { TCorrectionRequest } from "@/types/user.type";

type TOwner = "vendor" | "fleetManager";
type TOption = { value: string; labelKey: string };

// Profile fields the admin can open (sent as `fields`).
const FIELD_OPTIONS: TOption[] = [
  { value: "contactNumber", labelKey: "phone_number" },
  { value: "name", labelKey: "name" },
  { value: "address", labelKey: "address" },
  { value: "businessDetails", labelKey: "business_details" },
  { value: "bankDetails", labelKey: "bank_details" },
];

// Documents (sent as `docTitles`). myPhoto, storePhoto and menuUpload are left
// out: the API always lets the owner change those.
const DOC_OPTIONS: Record<TOwner, TOption[]> = {
  vendor: [
    { value: "idProofFront", labelKey: "id_proof_front" },
    { value: "idProofBack", labelKey: "id_proof_back" },
    { value: "businessLicenseDoc", labelKey: "business_license" },
    { value: "taxDoc", labelKey: "tax_document" },
    { value: "agoserisHaccpCertificate", labelKey: "agoserisHaccpCertificate" },
    { value: "ibanProof", labelKey: "iban_proof" },
  ],
  fleetManager: [
    { value: "idProofFront", labelKey: "id_proof_front" },
    { value: "idProofBack", labelKey: "id_proof_back" },
    { value: "businessLicense", labelKey: "business_license" },
    { value: "activityDocument", labelKey: "activity_document" },
    { value: "proofOfAddress", labelKey: "proof_of_address" },
    { value: "ibanProof", labelKey: "iban_proof" },
  ],
};

const canRequest = (status?: string) => status === "APPROVED" || status === "SUBMITTED";

const fmtDate = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : format(d, "dd MMM yyyy, HH:mm");
};

/** The "Allow changes" button for the details page's action row. */
export function AllowChangesButton({
  owner,
  userId,
  status,
  correctionRequest,
}: {
  owner: TOwner;
  userId?: string;
  status?: string;
  correctionRequest?: TCorrectionRequest | null;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  if (!userId || !canRequest(status) || correctionRequest?.status === "PENDING") return null;

  return (
    <>
      <ActionButton
        onClick={() => setOpen(true)}
        label={t("pca_allow_changes")}
        icon={<LockOpen size={18} />}
        variant="warning"
      />
      {open && <AllowChangesDialog owner={owner} userId={userId} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Shows what is open right now (or when the last changes were finished). */
export function ChangeAccessNotice({
  owner,
  correctionRequest,
}: {
  owner: TOwner;
  correctionRequest?: TCorrectionRequest | null;
}) {
  const { t } = useTranslation();
  const grant = correctionRequest;
  if (!grant?.status) return null;

  const labelOf = (value: string, options: TOption[]) => {
    const hit = options.find((o) => o.value === value);
    return hit ? t(hit.labelKey) : value;
  };

  if (grant.status !== "PENDING") {
    const when = fmtDate(grant.fulfilledAt);
    return when ? (
      <p data-testid="pca-last" className="my-2 text-xs text-gray-500">
        {t("pca_last_finished").replace("{date}", when)}
      </p>
    ) : null;
  }

  const items = [
    ...(grant.fields ?? []).map((f) => labelOf(f, FIELD_OPTIONS)),
    ...(grant.docTitles ?? []).map((d) => labelOf(d, DOC_OPTIONS[owner])),
  ];

  return (
    <div
      data-testid="pca-open"
      className="my-2 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
    >
      <LockOpen className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="space-y-1">
        <p className="font-semibold">{t(owner === "vendor" ? "pca_open_title_vendor" : "pca_open_title_fleet")}</p>
        <p>
          <span className="font-medium">{t("pca_open_items")}:</span> {items.join(", ") || "—"}
        </p>
        {grant.remarks && (
          <p>
            <span className="font-medium">{t("remarks")}:</span> {grant.remarks}
          </p>
        )}
        {fmtDate(grant.requestedAt) && (
          <p className="text-xs">{t("pca_opened_on").replace("{date}", fmtDate(grant.requestedAt))}</p>
        )}
      </div>
    </div>
  );
}

function AllowChangesDialog({
  owner,
  userId,
  onClose,
}: {
  owner: TOwner;
  userId: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [fields, setFields] = useState<string[]>([]);
  const [docs, setDocs] = useState<string[]>([]);
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const toggle = (list: string[], set: (v: string[]) => void, value: string, on: boolean) => {
    set(on ? [...list, value] : list.filter((v) => v !== value));
    setError("");
  };

  const canSubmit = fields.length + docs.length > 0 && !busy;

  const submit = async () => {
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    const result = await requestCorrectionsReq(userId, {
      ...(fields.length && { fields }),
      ...(docs.length && { docTitles: docs }),
      ...(remarks.trim() && { remarks: remarks.trim() }),
    });
    setBusy(false);
    if (!result?.success) {
      const sources = (result?.data as { errorSources?: { message?: string }[] } | null)?.errorSources;
      setError(sources?.[0]?.message || result?.message || t("pca_failed"));
      return;
    }
    toast.success(t("pca_done"));
    onClose();
    router.refresh();
  };

  const group = (title: string, options: TOption[], list: string[], set: (v: string[]) => void) => (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium text-gray-700">{title}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((o) => {
          const id = `pca-${o.value}`;
          return (
            <label key={o.value} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm text-gray-800">
              <Checkbox
                id={id}
                checked={list.includes(o.value)}
                onCheckedChange={(c) => toggle(list, set, o.value, c === true)}
                className="data-[state=checked]:border-[#DC3173] data-[state=checked]:bg-[#DC3173]"
              />
              {t(o.labelKey)}
            </label>
          );
        })}
      </div>
    </fieldset>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("pca_allow_changes")}</DialogTitle>
          <DialogDescription>
            {t(owner === "vendor" ? "pca_desc_vendor" : "pca_desc_fleet")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {group(t("pca_fields"), FIELD_OPTIONS, fields, setFields)}
          {group(t("pca_documents"), DOC_OPTIONS[owner], docs, setDocs)}
          <div className="space-y-1">
            <label htmlFor="pca-remarks" className="text-sm font-medium text-gray-700">
              {t("pca_remarks_label")}
            </label>
            <Textarea
              id="pca-remarks"
              value={remarks}
              maxLength={500}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder={t("pca_remarks_placeholder")}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={!canSubmit}
            onClick={submit}
            className="bg-[#DC3173] text-white hover:bg-[#c02a64]"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("pca_submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
