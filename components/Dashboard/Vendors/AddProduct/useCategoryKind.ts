"use client";

import { useEffect, useRef } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { KIND_SETTINGS, kindOfClassification, taxIdForRate, type TProductKind } from "@/utils/productKind";
import type { TProductCategory } from "@/types/category.type";
import type { TTax } from "@/types/tax.type";

/**
 * Food / Drinks from the product's main category (29 Nov 2026): when the
 * vendor picks a Food or Drinks category, VAT and the SDR deposit are filled
 * in (Food 13%, no SDR; Drinks 23%, SDR on). Only on a change of category, so
 * opening a saved product never rewrites what it has; the vendor can still
 * change both afterwards.
 *
 * Returns the main category's kind (null when it has no type yet), for the
 * note on the Pricing step.
 */
export function useCategoryKind(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    form: UseFormReturn<any>,
    categories: TProductCategory[] | undefined,
    taxes: TTax[] | undefined,
): TProductKind | null {
    const categoryId: string = useWatch({ control: form.control, name: "category" }) ?? "";
    const previous = useRef(categoryId);
    const category = categories?.find((c) => c._id === categoryId);
    const kind = kindOfClassification(category?.classification);

    useEffect(() => {
        if (categoryId === previous.current) return;
        previous.current = categoryId;
        if (kind) applyKind(form, kind, taxes);
    }, [categoryId, kind, form, taxes]);

    return kind;
}

/** Set VAT and SDR to the kind's settings (also the Pricing note's "Use" button). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applyKind(form: UseFormReturn<any>, kind: TProductKind, taxes: TTax[] | undefined) {
    const taxId = taxIdForRate(taxes, KIND_SETTINGS[kind].rate);
    if (taxId) form.setValue("taxId", taxId, { shouldDirty: true, shouldValidate: true });
    form.setValue("sdrApplicable", KIND_SETTINGS[kind].sdr, { shouldDirty: true });
}
