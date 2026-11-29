"use client";

/**
 * Phone / Mobile for a vendor, branch or fleet manager (plan.md Phase 4,
 * 29 Nov 2026): Portugal only, a fixed +351 and the 9 digits after it. A PT
 * mobile (91/92/93/96) or a PT landline (21–29). Replaces the country picker,
 * which let any country through only for the API to refuse it.
 *
 * The form keeps the whole number (`+351212345678`), as before, so the save
 * code sends it unchanged.
 */

import { Info, Phone } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import { isPtLandline, normalizePtPhone, ptNationalDigits } from "@/utils/ptPhone";

interface IProps {
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  invalid?: boolean;
}

export default function PtPhoneInput({ value, onChange, onBlur, name, invalid }: IProps) {
  const { t } = useTranslation();
  const digits = ptNationalDigits(value);
  const full = normalizePtPhone(value);
  // A number saved before this change from another country: show what it was.
  const foreign = Boolean(value) && full !== "+351" && !full.startsWith("+351");
  const landline = isPtLandline(full);

  return (
    <div>
      <div
        className={`flex h-[46px] items-stretch overflow-hidden rounded-lg border bg-white transition-colors focus-within:ring-2 ${
          invalid
            ? "border-red-400 focus-within:ring-red-200"
            : "border-[#D1D5DB] focus-within:border-[#DC3173] focus-within:ring-[#DC3173]/20"
        }`}
      >
        <span className="flex items-center gap-2 border-r border-[#D1D5DB] bg-gray-50 px-3 text-sm font-medium text-gray-600">
          <Phone className="h-4 w-4 text-gray-400" />
          +351
        </span>
        <input
          type="tel"
          name={name}
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="912 345 678"
          aria-invalid={invalid || undefined}
          value={digits}
          onBlur={onBlur}
          onChange={(e) => {
            // A pasted +351 / 00351 number keeps only its 9 digits.
            const raw = e.target.value.replace(/\D/g, "");
            const national =
              raw.length > 9 && raw.startsWith("00351") ? raw.slice(5)
                : raw.length > 9 && raw.startsWith("351") ? raw.slice(3)
                  : raw;
            onChange(`+351${national.slice(0, 9)}`);
          }}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm text-gray-700 outline-none"
        />
      </div>
      {foreign ? (
        <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t("phone_foreign_saved").replace("{number}", value ?? "")}
        </p>
      ) : landline ? (
        <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t("phone_landline_admin_hint")}
        </p>
      ) : invalid ? null : (
        // The red error below already says the rule, so the hint steps aside.
        <p className="mt-1 text-xs text-gray-500">{t("phone_pt_hint")}</p>
      )}
    </div>
  );
}
