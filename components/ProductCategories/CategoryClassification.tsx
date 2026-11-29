"use client";

/**
 * Food / Drinks on a product category (backend, 28 Nov 2026): `classification`
 * is "FOOD" | "DRINKS", required on create, and older categories have none
 * until they are edited. The picker, the ⓘ that explains it, the badge on the
 * list and the list's filter all live here.
 */

import { useEffect, useId, useRef, useState } from "react";
import { CupSoda, Info, UtensilsCrossed } from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";
import type { TCategoryClassification } from "@/types/category.type";

export const CLASSIFICATIONS: TCategoryClassification[] = ["FOOD", "DRINKS"];

const META = {
    FOOD: { icon: UtensilsCrossed, label: "category_type_food" },
    DRINKS: { icon: CupSoda, label: "category_type_drinks" },
} as const;

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** ⓘ next to the label: opens a short note on what Food and Drinks mean. */
export function ClassificationInfo({ align = "left" }: { align?: "left" | "right" }) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLSpanElement>(null);
    const panelId = useId();

    useEffect(() => {
        if (!open) return;
        const onDown = (event: PointerEvent) => {
            if (!box.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
        document.addEventListener("pointerdown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("pointerdown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <span ref={box} className="relative inline-flex">
            <button
                type="button"
                aria-label={t("category_type_info_label")}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-[#DC3173]/10 hover:text-[#DC3173] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC3173]/40"
            >
                <Info className="h-4 w-4" />
            </button>
            {open && (
                <span
                    id={panelId}
                    role="note"
                    className={cx(
                        "absolute top-full z-50 mt-2 block w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-4 text-left text-sm font-normal text-slate-600 shadow-lg",
                        align === "right" ? "right-0" : "left-0",
                    )}
                >
                    <span className="mb-2 block font-semibold text-slate-900">{t("category_type_info_title")}</span>
                    {CLASSIFICATIONS.map((value) => {
                        const Icon = META[value].icon;
                        return (
                            <span key={value} className="mb-2 flex gap-2">
                                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#DC3173]" />
                                <span>
                                    <span className="font-medium text-slate-800">{t(META[value].label)}: </span>
                                    {t(value === "FOOD" ? "category_type_info_food" : "category_type_info_drinks")}
                                </span>
                            </span>
                        );
                    })}
                    <span className="block border-t border-slate-100 pt-2 text-xs text-slate-500">
                        {t("category_type_info_note")}
                    </span>
                </span>
            )}
        </span>
    );
}

/** The required Food / Drinks choice in the add and edit forms. */
export function ClassificationChoice({
    value,
    onChange,
    error,
    missing = false,
}: {
    value?: TCategoryClassification | null;
    onChange: (value: TCategoryClassification) => void;
    error?: boolean;
    /** An older category that has no type yet: say so above the choice. */
    missing?: boolean;
}) {
    const { t } = useTranslation();
    const labelId = useId();
    return (
        <div>
            <div className="mb-3 flex items-center gap-1 text-sm font-medium text-gray-700">
                <UtensilsCrossed className="h-5 w-5 text-[#DC3173]" />
                <span id={labelId} className="ml-1">
                    {t("category_type")} <span className="text-[#DC3173]">*</span>
                </span>
                <ClassificationInfo />
            </div>
            {missing && !value && (
                <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{t("category_type_missing_note")}</p>
            )}
            <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-2 gap-2">
                {CLASSIFICATIONS.map((option) => {
                    const Icon = META[option].icon;
                    const selected = value === option;
                    return (
                        <button
                            key={option}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => onChange(option)}
                            className={cx(
                                "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC3173]/40",
                                selected
                                    ? "border-[#DC3173] bg-[#DC3173]/10 text-[#DC3173]"
                                    : error
                                        ? "border-red-300 bg-white text-gray-600 hover:bg-gray-50"
                                        : "border-gray-300 bg-white text-gray-600 hover:bg-gray-50",
                            )}
                        >
                            <Icon className="h-4 w-4" />
                            {t(META[option].label)}
                        </button>
                    );
                })}
            </div>
            {error && <p className="mt-2 text-sm text-red-500">{t("category_type_required")}</p>}
        </div>
    );
}

/** Food / Drinks tag on a category; "Type not set" for older ones. */
export function ClassificationBadge({ value }: { value?: TCategoryClassification | null }) {
    const { t } = useTranslation();
    if (!value || !META[value]) {
        return (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                {t("category_type_not_set")}
            </span>
        );
    }
    const Icon = META[value].icon;
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#DC3173]/10 px-2 py-0.5 text-xs font-semibold text-[#DC3173]">
            <Icon className="h-3 w-3" />
            {t(META[value].label)}
        </span>
    );
}

export type TClassificationFilter = "ALL" | TCategoryClassification | "NONE";

/**
 * All | Food | Drinks above the category list. Counts and "Not set" only when
 * `counts` is given (the vendor's categories page filters through the API,
 * which can't count or find the ones without a type).
 */
export function ClassificationFilter({
    value,
    onChange,
    counts,
}: {
    value: TClassificationFilter;
    onChange: (value: TClassificationFilter) => void;
    counts?: Record<TClassificationFilter, number>;
}) {
    const { t } = useTranslation();
    const options: { key: TClassificationFilter; label: string }[] = [
        { key: "ALL", label: t("all") },
        { key: "FOOD", label: t("category_type_food") },
        { key: "DRINKS", label: t("category_type_drinks") },
        // Only while some categories still have no type.
        ...(counts && counts.NONE > 0 ? [{ key: "NONE" as const, label: t("category_type_not_set") }] : []),
    ];
    return (
        <div className="flex flex-wrap items-center gap-2">
            <div role="tablist" aria-label={t("category_type")} className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
                {options.map((option) => {
                    const active = value === option.key;
                    return (
                        <button
                            key={option.key}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => onChange(option.key)}
                            className={cx(
                                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                                active ? "bg-[#DC3173] text-white" : "text-slate-600 hover:bg-slate-50",
                            )}
                        >
                            {option.label}
                            {counts && <span
                                className={cx(
                                    "rounded-full px-1.5 text-xs tabular-nums",
                                    active ? "bg-white/25" : option.key === "NONE" ? "bg-amber-100 text-amber-800" : "bg-slate-100",
                                )}
                            >
                                {counts[option.key]}
                            </span>}
                        </button>
                    );
                })}
            </div>
            <ClassificationInfo />
        </div>
    );
}

/** Whether `category` passes the list filter. */
export function matchesClassification(
    category: { classification?: TCategoryClassification | null },
    filter: TClassificationFilter,
): boolean {
    if (filter === "ALL") return true;
    if (filter === "NONE") return !category.classification;
    return category.classification === filter;
}
