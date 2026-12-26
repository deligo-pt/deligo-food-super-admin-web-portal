"use client";

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/use-translation";
import { platformSharePercent } from "@/utils/offer.util";
import { useFormContext } from "react-hook-form";

type TShareForm = { vendorSharePercent?: number; minOrderAmount?: number };

/** Platform-wide free delivery: how much of the delivery cost the vendor pays; the platform pays the rest. */
export default function VendorShareField() {
  const { t } = useTranslation();
  const { control, getFieldState, trigger } = useFormContext<TShareForm>();

  return (
    <FormField
      control={control}
      name="vendorSharePercent"
      render={({ field, fieldState }) => {
        const share = field.value ?? 0;
        return (
          <FormItem>
            <FormLabel className="font-medium text-sm text-gray-700">
              {t("vendor_share")} (%)
            </FormLabel>
            <FormControl>
              <Input
                type="number"
                min={0}
                max={100}
                step="any"
                placeholder="0"
                className="h-12 text-base"
                name={field.name}
                ref={field.ref}
                onBlur={(e) => {
                  // A lone "-" fires no change event, so it is caught here.
                  if (e.target.validity.badInput) field.onChange(NaN);
                  field.onBlur();
                }}
                value={Number.isNaN(field.value) ? "" : (field.value ?? "")}
                onChange={(e) => {
                  // Text that isn't a number must not count as "empty" (the platform pays all).
                  field.onChange(
                    e.target.validity.badInput
                      ? NaN
                      : e.target.value === ""
                        ? undefined
                        : Number(e.target.value),
                  );
                  // Whether a minimum order is required depends on this share.
                  if (getFieldState("minOrderAmount").error) trigger("minOrderAmount");
                }}
              />
            </FormControl>
            {!fieldState.invalid && share >= 0 && share <= 100 && (
              <p className="text-xs text-gray-500">
                {t("offer_share_split")
                  .replace("{vendor}", String(share))
                  .replace("{platform}", String(platformSharePercent(share)))}
                {share > 0 && ` ${t("offer_share_needs_min")}`}
              </p>
            )}
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}
