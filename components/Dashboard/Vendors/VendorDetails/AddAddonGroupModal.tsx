/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDown, ArrowUp, Check, CupSoda, Pencil, UtensilsCrossed, XIcon } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
    commonPrice,
    commonSdr,
    commonTax,
    firstGroupError,
    kindOfOptions,
    sortByName,
    presentText,
    nameTaken,
    optionOrderToSave,
    withKind,
    withPrice,
} from "@/utils/addonGroup";
import { KIND_SETTINGS, kindOfRate, taxIdForRate, type TProductKind } from "@/utils/productKind";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { TAddonGroup, TAddonOption } from "@/types/add-ons.type";
import { TTax } from "@/types/tax.type";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { FieldErrors, Path, useFieldArray, useForm, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { useStore } from "@/store/store";
import { translateObject } from "@/utils/translation/translationObject";
import { createAddonGroupValidationSchema } from "@/validations/item/addons.validation";
import {
    createAdminAddonGroupReq,
    getAddonGroupReq,
    reorderAddonOptionsReq,
    updateAddOnsGroup,
} from "@/services/dashboard/product/product.service";

const PRIMARY = "#DC3173";

// Deposit charged per container. Display only, the backend is the source of truth.
const SDR_DEPOSIT_PER_CONTAINER = 0.1;
/** Every SDR option is one container (1 Dec 2026), as in the vendor panel. */
const SDR_CONTAINERS = 1;
const formatEuro = (n: number) => `${(Number.isFinite(n) ? n : 0).toFixed(2)} €`;

/** number inputs: no "-", "+", "e" → negatives / exponents can't be typed */
const blockInvalidNumberKeys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (["-", "+", "e", "E"].includes(e.key)) e.preventDefault();
};

/** "" → NaN (so the field can be cleared while typing), negatives → 0 */
const parseNonNegative = (raw: string) =>
    raw === "" ? NaN : Math.max(0, parseFloat(raw));

/** same, but whole numbers only (min / max selectable) */
const parseNonNegativeInt = (raw: string) => {
    const n = parseNonNegative(raw);
    return Number.isNaN(n) ? n : Math.trunc(n);
};

type TAddonGroupForm = z.infer<typeof createAddonGroupValidationSchema>;
type TOptionForm = TAddonGroupForm["options"][number];
type Lang = "en" | "pt";
type TLocalized = TAddonGroup["title"]; // { en?: string; pt?: string }

/** changed fields of a SAVED option (identified by sku / _id) */
type TAddonOptionPatch = Partial<Omit<TAddonOption, "sdr">> & {
    sdr?: { applicable: boolean; containerCount?: number };
};

/** what the edit request sends: only the changed parts */
type TAddonGroupPatch = {
    title?: TLocalized;
    name?: TLocalized;
    minSelectable?: number;
    maxSelectable?: number;
    options?: (TAddonOption | TAddonOptionPatch)[];
};

interface IProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    vendorId: string;
    prevValues?: TAddonGroup;
    taxes: TTax[];
    /** clone → the create form, filled from `prevValues` (a new title is needed). */
    actionType?: "create" | "edit" | "clone";
    t: (key: string) => string;
    /** Every group of this vendor, for the duplicate-title check (plan.md §11.5). */
    allGroups?: TAddonGroup[];
}

// ────────────────────────────────────────────────
// helpers
// ────────────────────────────────────────────────

/** API option → form option (tax always as id, SDR only when ON) */
const toFormOption = (o: TAddonOption): TOptionForm => ({
    _id: o?._id,
    sku: o?.sku,
    isActive: o?.isActive,
    name: { en: o?.name?.en || "", pt: o?.name?.pt || "" },
    price: Number(o?.price ?? 0),
    tax: typeof o?.tax === "string" ? o.tax : o?.tax?._id || "",
    sdr: o?.sdr?.applicable
        ? {
            applicable: true,
            containerCount: SDR_CONTAINERS,
        }
        : undefined,
});

/** form option → full API option (used for NEW options) */
const toApiOption = (o: TOptionForm): TAddonOption => ({
    name: o.name,
    price: Number(o.price),
    tax: o.tax,
    ...(o.sdr?.applicable
        ? {
            sdr: {
                applicable: true,
                containerCount: SDR_CONTAINERS,
            },
        }
        : {}),
});

// ────────────────────────────────────────────────
// small UI pieces
// ────────────────────────────────────────────────

/** A single option inside the group (new OR existing). */
function OptionCard({
    form,
    index,
    option,
    error,
    taxes,
    lang,
    t,
    onRemove,
    onMoveUp,
    onMoveDown,
}: {
    form: UseFormReturn<TAddonGroupForm>;
    index: number;
    option: TOptionForm;
    error?: any;
    taxes: TTax[];
    lang: Lang;
    t: (key: string) => string;
    /** only passed for options that are not saved yet */
    onRemove?: () => void;
    /** Arrange by hand — only when creating (plan.md §11.7). */
    onMoveUp?: () => void;
    onMoveDown?: () => void;
}) {
    const [isEditing, setIsEditing] = useState(false);
    const showEditor = isEditing || !!error; // always reveal an invalid card

    const name = option.name?.[lang] || option.name?.en || option.name?.pt || "";
    const taxObj = taxes.find((tx) => tx._id === option.tax);
    const sdr = option.sdr;

    const setSdr = (value: TOptionForm["sdr"]) =>
        form.setValue(`options.${index}.sdr` as Path<TAddonGroupForm>, value as any, {
            shouldDirty: true,
            shouldValidate: true,
        });

    return (
        <div className="space-y-3 rounded-xl border border-[#DC3173]/25 bg-[#DC3173]/5 p-3">
            {/* header */}
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-900">{name || "—"}</p>
                    <p className="text-xs text-gray-500">
                        {t("price") || "Price"}: {formatEuro(Number(option.price))} ·{" "}
                        {t("incl_tax") || "incl. Tax"}: {taxObj?.taxRate ?? 0}%
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    {(onMoveUp || onMoveDown) && (
                        <>
                            <button
                                type="button"
                                disabled={!onMoveUp}
                                onClick={onMoveUp}
                                aria-label={`${t("addon_order_up")}: ${name}`}
                                title={t("addon_order_up")}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-white hover:text-[#DC3173] disabled:pointer-events-none disabled:opacity-30"
                            >
                                <ArrowUp className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                disabled={!onMoveDown}
                                onClick={onMoveDown}
                                aria-label={`${t("addon_order_down")}: ${name}`}
                                title={t("addon_order_down")}
                                className="rounded-md p-1.5 text-gray-500 hover:bg-white hover:text-[#DC3173] disabled:pointer-events-none disabled:opacity-30"
                            >
                                <ArrowDown className="h-4 w-4" />
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => setIsEditing((v) => !v)}
                        className="rounded-md p-1.5 text-gray-500 hover:bg-white hover:text-gray-800"
                        title={isEditing ? t("done") || "Done" : t("edit") || "Edit"}
                    >
                        {showEditor ? (
                            <Check className="h-4 w-4" />
                        ) : (
                            <Pencil className="h-4 w-4" />
                        )}
                    </button>
                    {onRemove && (
                        <button
                            type="button"
                            onClick={onRemove}
                            className="rounded-md p-1.5 text-gray-400 hover:bg-white hover:text-red-600"
                            title={t("remove") || "Remove"}
                        >
                            <XIcon className="h-4 w-4" />
                        </button>
                    )}
                </div>
            </div>

            {/* editor (name / price / tax) */}
            {showEditor && (
                <div className="grid grid-cols-1 gap-3 border-t border-[#DC3173]/15 pt-3 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name={`options.${index}.name.${lang}` as Path<TAddonGroupForm>}
                        render={({ field }) => (
                            <FormItem className="sm:col-span-2">
                                <FormLabel>{t("option_name")}</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        value={(field.value as string) ?? ""}
                                        placeholder={t("add_an_option_name")}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name={`options.${index}.price` as Path<TAddonGroupForm>}
                        render={({ field }) => {
                            const v = field.value as number | undefined;
                            return (
                                <FormItem>
                                    <FormLabel>{t("option_price")}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={v === undefined || Number.isNaN(v) ? "" : v}
                                            onKeyDown={blockInvalidNumberKeys}
                                            onChange={(e) =>
                                                field.onChange(parseNonNegative(e.target.value))
                                            }
                                            onBlur={() => {
                                                // empty → default 0 (0 is allowed, negative is not)
                                                if (v === undefined || Number.isNaN(v)) field.onChange(0);
                                                field.onBlur();
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            );
                        }}
                    />

                    <FormField
                        control={form.control}
                        name={`options.${index}.tax` as Path<TAddonGroupForm>}
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("option_tax")}</FormLabel>
                                <Select
                                    value={(field.value as string) || ""}
                                    onValueChange={field.onChange}
                                >
                                    <FormControl>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder={t("select_tax")} />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {taxes.map((tax) => (
                                            <SelectItem key={tax._id} value={tax._id}>
                                                {tax.taxName?.[lang]} ({tax.taxRate}%)
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
            )}

            {/* SDR row */}
            <div className="flex flex-wrap items-center gap-3">
                <Switch
                    checked={!!sdr?.applicable}
                    onCheckedChange={(on) =>
                        setSdr(on ? { applicable: true, containerCount: SDR_CONTAINERS } : undefined)
                    }
                    className="data-[state=checked]:bg-[#DC3173]"
                />
                <span className="text-sm font-semibold text-gray-700">SDR</span>
            </div>
            {sdr?.applicable && (
                <p className="text-xs text-gray-500">
                    ={" "}
                    <span className="font-semibold text-gray-700">
                        +{formatEuro(SDR_DEPOSIT_PER_CONTAINER)}
                    </span>{" "}
                    {t("deposit") || "deposit"}
                </p>
            )}
        </div>
    );
}

// ────────────────────────────────────────────────
// main modal
// ────────────────────────────────────────────────
export default function AddAddonGroupModal({
    open,
    onOpenChange,
    vendorId,
    prevValues,
    taxes,
    t,
    actionType = "create",
    allGroups = [],
}: IProps) {
    const { lang } = useStore();
    const L = lang as Lang;
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);

    const isEditMode = actionType === "edit";
    const isCloneMode = actionType === "clone";
    const isCreateMode = !isEditMode && !isCloneMode;
    /** Create and Clone both save a new group. */
    const isNewGroup = !isEditMode;
    /** The options a copy starts with: the original's, without their ids. */
    const clonedOptions = (): TOptionForm[] =>
        (prevValues?.options || []).map((o) => {
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { _id, sku, isActive, ...rest } = toFormOption(o);
            return rest;
        });

    const buildDefaults = (): TAddonGroupForm => ({
        title: {
            en: prevValues?.title?.en || "",
            pt: prevValues?.title?.pt || "",
        },
        name: {
            en: prevValues?.name?.en || "",
            pt: prevValues?.name?.pt || "",
        },
        minSelectable: prevValues?.minSelectable ?? 0,
        maxSelectable: prevValues?.maxSelectable ?? 1,
        // Edit → existing options are loaded into the form so they can be edited
        // Clone → the original's options, saved as new ones
        options: isEditMode
            ? (prevValues?.options || []).map(toFormOption)
            : isCloneMode
              ? clonedOptions()
              : [],
        currentLang: lang,
    });

    const form = useForm<TAddonGroupForm>({
        resolver: zodResolver(createAddonGroupValidationSchema),
        defaultValues: buildDefaults(),
    });

    const {
        formState: { isSubmitting, isSubmitted, errors },
    } = form;

    const { fields, append, remove, replace, move } = useFieldArray({
        control: form.control,
        name: "options",
    });
    const options = form.watch("options") ?? [];
    const watchedTitle = (form.watch(`title.${L}`) as string | undefined) ?? "";
    // The name must be unique per store, the title may repeat (backend 5 Dec
    // 2026). A copy may not keep the original's name, so only Edit skips its
    // own group. The server's 409 is the final word.
    const watchedName = (form.watch(`name.${L}`) as string | undefined) ?? "";
    const nameIsTaken = nameTaken(allGroups, watchedName, L, isEditMode ? prevValues?._id : undefined);

    // snapshot of the saved options, used to send ONLY what changed
    const originalBySku = useMemo(() => {
        const map = new Map<string, TOptionForm>();
        (prevValues?.options || []).forEach((o) => {
            const f = toFormOption(o);
            if (f.sku) map.set(f.sku, f);
        });
        return map;
    }, [prevValues]);

    // ── "add a new option" draft form ───────────────
    // What the saved options share (Edit): the group price, Food | Drinks
    // and the "new option" box start from it (plan.md §11.5).
    const savedOptions = isEditMode || isCloneMode ? (prevValues?.options || []).map(toFormOption) : [];
    const savedPrice = commonPrice(savedOptions);
    const savedSdr = commonSdr(savedOptions);
    const priceText = (price: number | undefined) => (price === undefined ? "" : String(price));

    // One price for the whole group; "" = not set.
    const [groupPrice, setGroupPrice] = useState(priceText(savedPrice));
    const [sortAz, setSortAz] = useState(false);

    const [draftName, setDraftName] = useState("");
    const [draftPrice, setDraftPrice] = useState(priceText(savedPrice) || "0");
    const [draftTax, setDraftTax] = useState(commonTax(savedOptions));
    const [draftSdr, setDraftSdr] = useState(!!savedSdr);

    const resetDraft = () => {
        setDraftName("");
        setDraftPrice(priceText(savedPrice) || "0");
        setDraftTax(commonTax(savedOptions));
        setDraftSdr(!!savedSdr);
    };

    const resetEverything = () => {
        form.reset(buildDefaults());
        resetDraft();
        setGroupPrice(priceText(savedPrice));
        setSortAz(false);
    };

    // Food | Drinks: lit when every option has that kind's VAT; with no
    // options yet, from the "new option" box.
    const draftRate = taxes?.find((tax) => tax._id === draftTax)?.taxRate;
    const currentKind = options.length
        ? kindOfOptions(options, taxes)
        : kindOfRate(draftRate === undefined ? null : Number(draftRate));
    const missingRate = (kind: TProductKind) => !taxIdForRate(taxes, KIND_SETTINGS[kind].rate);

    const pickKind = (kind: TProductKind) => {
        const taxId = taxIdForRate(taxes, KIND_SETTINGS[kind].rate);
        if (!taxId) return;
        const current = form.getValues("options").map((option) => ({
            ...option,
            sdr: option.sdr ?? { applicable: false, containerCount: SDR_CONTAINERS },
        }));
        replace(withKind(current, kind, taxes));
        setDraftTax(taxId);
        setDraftSdr(KIND_SETTINGS[kind].sdr);
    };

    const changeGroupPrice = (raw: string) => {
        const text = raw !== "" && parseFloat(raw) < 0 ? "0" : raw;
        setGroupPrice(text);
        const price = parseFloat(text);
        if (text === "" || Number.isNaN(price)) return;
        replace(withPrice(form.getValues("options"), price));
        setDraftPrice(text);
    };

    const toggleSort = (checked: boolean) => {
        setSortAz(checked);
        if (checked) replace(sortByName(form.getValues("options"), L));
    };

    // (re)load the form every time the modal opens / another group is chosen
    useEffect(() => {
        if (open) resetEverything();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, actionType, prevValues, lang]);

    // after a failed submit, re-check max/options when the option count changes
    // (otherwise the "max cannot exceed options" error would stay stale)
    useEffect(() => {
        if (isSubmitted) form.trigger(["maxSelectable", "options"]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fields.length]);

    const addDraftOption = () => {
        const price = parseFloat(draftPrice);
        if (!draftName.trim() || Number.isNaN(price) || price < 0 || !draftTax) {
            toast.error(
                "Please fill in option name, price, and select tax."
            );
            return;
        }

        const added: TOptionForm = {
            name: {
                en: L === "en" ? draftName.trim() : "",
                pt: L === "pt" ? draftName.trim() : "",
            },
            price,
            tax: draftTax,
            ...(draftSdr
                ? { sdr: { applicable: true, containerCount: SDR_CONTAINERS } }
                : {}),
        };
        if (sortAz) replace(sortByName([...form.getValues("options"), added], L));
        else append(added);
        // The next option starts like this one: usually every extra in a
        // group has the same price, VAT and SDR.
        setDraftName("");
        setDraftPrice(groupPrice || "0");
    };

    // ────────────────────────────────────────────────
    // submit handlers
    // ────────────────────────────────────────────────
    const handleError = (result: any, toastId: string | number) => {
        // 409 GROUP_ALREADY_EXISTS: said at the name box.
        if (result?.errorKey === "GROUP_ALREADY_EXISTS") {
            toast.dismiss(toastId);
            form.setError(`name.${L}`, { message: t("addon_group_name_taken") });
            form.setFocus(`name.${L}`);
            return;
        }
        const errorSources = result?.data?.errorSources;
        if (errorSources?.length > 0) {
            errorSources.forEach((err: any) =>
                toast.error(err?.message, { id: toastId })
            );
        } else {
            toast.error(result.message || "Operation failed", { id: toastId });
        }
    };

    const handleCreateGroup = async (data: TAddonGroupForm) => {
        if (nameTaken(allGroups, data.name?.[L] ?? "", L)) {
            form.setError(`name.${L}`, { message: t("addon_group_name_taken") });
            return;
        }
        const toastId = toast.loading("Creating add-on group...");

        const payload = {
            ...(vendorId && { vendorId }),
            title: data.title,
            // Optional; sent only with text in it.
            ...(data.name?.[L]?.trim() ? { name: data.name } : {}),
            minSelectable: data.minSelectable,
            maxSelectable: data.maxSelectable,
            // A→Z when asked. Only a new group keeps this order: the API
            // doesn't reorder an existing one (plan.md §11.1).
            options: (sortAz ? sortByName(data.options, L) : data.options).map(toApiOption),
        };

        try {
            const translated = await translateObject(payload, lang);

            const result = await createAdminAddonGroupReq({
                ...payload,
                title: translated.title,
                options: translated.options,
                // Empty languages left out ("" is refused); undefined → not sent.
                name: presentText(translated.name),
            } as Parameters<typeof createAdminAddonGroupReq>[0]);

            if (result.success) {
                toast.success(result.message || "Add-on group created successfully!", {
                    id: toastId,
                });
                resetEverything();
                router.refresh();
                onOpenChange(false);
            } else {
                handleError(result, toastId);
            }
        } catch (err: any) {
            toast.error(err?.message || "Something went wrong", { id: toastId });
        }
    };

    /** name object with only the current language filled (the other one gets re-translated) */
    const localized = (value: string): TLocalized =>
        L === "en" ? { en: value, pt: "" } : { en: "", pt: value };

    /**
     * Edit payload = ONLY what changed:
     *  - title / minSelectable / maxSelectable  → only if changed
     *  - options → changed saved options as { _id?, sku, ...changedFields }
     *              + brand-new options (no sku) as full objects
     */
    const buildEditPayload = (data: TAddonGroupForm): TAddonGroupPatch => {
        const payload: TAddonGroupPatch = {};

        const newTitle = (data.title?.[L] || "").trim();
        if (newTitle !== (prevValues?.title?.[L] || "").trim()) {
            payload.title = localized(newTitle);
        }
        const newName = (data.name?.[L] || "").trim();
        if (newName && newName !== (prevValues?.name?.[L] || "").trim()) {
            payload.name = localized(newName);
        }
        if (data.minSelectable !== prevValues?.minSelectable) {
            payload.minSelectable = data.minSelectable;
        }
        if (data.maxSelectable !== prevValues?.maxSelectable) {
            payload.maxSelectable = data.maxSelectable;
        }

        const changedOptions: (TAddonOption | TAddonOptionPatch)[] = [];
        data.options.forEach((opt) => {
            // new option → send everything
            if (!opt.sku) {
                changedOptions.push(toApiOption(opt));
                return;
            }

            const orig = originalBySku.get(opt.sku);
            if (!orig) return;

            const diff: TAddonOptionPatch = {};

            const newName = (opt.name?.[L] || "").trim();
            if (newName !== (orig.name?.[L] || "").trim()) {
                diff.name = localized(newName);
            }
            if (Number(opt.price) !== Number(orig.price)) {
                diff.price = Number(opt.price);
            }
            if (opt.tax !== orig.tax) diff.tax = opt.tax;

            const sdrChanged = !!opt.sdr?.applicable !== !!orig.sdr?.applicable;
            // A count above one, saved before, becomes one — but only along
            // with another change to this option.
            const savedCount = prevValues?.options?.find((o) => o.sku === opt.sku)?.sdr?.containerCount;
            const fixCount =
                !!opt.sdr?.applicable &&
                Object.keys(diff).length > 0 &&
                Number(savedCount ?? SDR_CONTAINERS) !== SDR_CONTAINERS;
            if (sdrChanged || fixCount) {
                diff.sdr = opt.sdr?.applicable
                    ? { applicable: true, containerCount: SDR_CONTAINERS }
                    : { applicable: false };
            }

            if (Object.keys(diff).length > 0) {
                changedOptions.push({
                    ...(opt._id ? { _id: opt._id } : {}),
                    sku: opt.sku,
                    ...diff,
                });
            }
        });

        if (changedOptions.length > 0) payload.options = changedOptions;
        return payload;
    };

    const handleEditGroup = async (data: TAddonGroupForm) => {
        if (!prevValues?._id) return;
        if (nameTaken(allGroups, data.name?.[L] ?? "", L, prevValues._id)) {
            form.setError(`name.${L}`, { message: t("addon_group_name_taken") });
            return;
        }

        // A saved name can be changed but not removed (the API rejects ""
        // and null): stop an emptied box instead of silently keeping it.
        if (!(data.name?.[L] || "").trim() && presentText(prevValues.name)) {
            form.setError(`name.${L}`, { message: t("addon_group_name_keep") });
            return;
        }

        const payload = buildEditPayload(data);
        // The order on screen (arrows or A→Z): saved with the reorder
        // endpoint (5 Dec 2026), as an update doesn't reorder.
        const wantedOrder = sortAz ? sortByName(data.options, L) : data.options;
        const orderChanged = optionOrderToSave(wantedOrder, prevValues.options ?? [], L) !== null;
        const groupId = prevValues._id;

        /** False when the order couldn't be saved. */
        const saveOrder = async () => {
            const fresh = await getAddonGroupReq(groupId);
            if (!fresh.success || !fresh.data) return false;
            const order = optionOrderToSave(wantedOrder, (fresh.data as TAddonGroup).options ?? [], L);
            if (!order) return true;
            return !!(await reorderAddonOptionsReq(groupId, order, vendorId)).success;
        };

        if (Object.keys(payload).length === 0 && !orderChanged) {
            toast.info(t("no_changes_to_save") || "No changes to save.");
            return;
        }

        const toastId = toast.loading("Updating add-on group...");

        // Only the order changed: no update to send.
        if (Object.keys(payload).length === 0) {
            if (await saveOrder()) {
                toast.success(t("addon_order_saved"), { id: toastId });
                resetEverything();
                router.refresh();
                onOpenChange(false);
            } else {
                toast.error(t("addon_order_save_failed"), { id: toastId });
                router.refresh();
            }
            return;
        }

        try {
            const needsTranslation = !!(payload.title || payload.name || payload.options);
            const translated: any = needsTranslation
                ? await translateObject(payload as any, lang)
                : payload;

            const finalPayload: TAddonGroupPatch = {
                ...payload,
                ...(payload.title ? { title: translated.title } : {}),
                ...(payload.name ? { name: presentText(translated.name) } : {}),
                ...(payload.options ? { options: translated.options } : {}),
            };

            const result = await updateAddOnsGroup(
                prevValues._id,
                finalPayload as unknown as Parameters<typeof updateAddOnsGroup>[1]
            );

            if (result.success) {
                if (!(await saveOrder())) {
                    toast.error(t("addon_order_save_failed"), { id: toastId });
                    resetEverything();
                    router.refresh();
                    onOpenChange(false);
                    return;
                }
                toast.success(result.message || "Add-on group updated successfully!", {
                    id: toastId,
                });
                resetEverything();
                router.refresh();
                onOpenChange(false);
            } else {
                handleError(result, toastId);
            }
        } catch (err: any) {
            toast.error(err?.message || "Something went wrong", { id: toastId });
        }
    };

    const onSubmit = (data: TAddonGroupForm) =>
        isEditMode ? handleEditGroup(data) : handleCreateGroup(data);

    /** Says which box is wrong and scrolls to it. */
    const onInvalid = (invalid: FieldErrors<TAddonGroupForm>) => {
        const first = firstGroupError(invalid as Record<string, unknown>);
        if (!first) return;
        const boxes = {
            title: t("group_title"),
            name: t("addon_group_name"),
            min: t("min_select"),
            max: t("max_select"),
            options: "",
        };
        const option = first.option === undefined ? undefined : form.getValues(`options.${first.option}`);
        const optionName = option?.name?.[L] || option?.name?.en || option?.name?.pt || "";
        const where = first.option === undefined ? boxes[first.field] : `#${first.option + 1} ${optionName}`.trim();
        toast.error(where ? `${where}: ${t(first.message)}` : t(first.message));
        // After the render that shows the message.
        setTimeout(() => {
            formRef.current
                ?.querySelector('[data-slot="form-message"], [data-form-error]')
                ?.scrollIntoView({ block: "center", behavior: "smooth" });
        }, 50);
    };

    // array-level error (e.g. "At least one option...")
    const optionsRootError =
        (errors.options as any)?.message || (errors.options as any)?.root?.message;

    // ────────────────────────────────────────────────
    // UI
    // ────────────────────────────────────────────────
    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                if (!val) resetEverything();
                onOpenChange(val);
            }}
        >
            <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto p-6">
                <DialogHeader className="px-0">
                    <DialogTitle className="text-xl font-bold">
                        {isCreateMode && `${t("create")} ${t("addon_group")}`}
                        {isEditMode && `${t("edit")} ${t("addon_group")}`}
                        {isCloneMode && t("addon_clone_title")}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={form.handleSubmit(onSubmit, onInvalid)}
                        className="mt-4 space-y-4"
                    >
                        {/* ── Group fields ── */}
                        {lang === "en" && (
                            <FormField
                                control={form.control}
                                name="title.en"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("group_title")}</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder={t("drinks_upgrade")}
                                                {...field}
                                                value={field.value ?? ""}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                        {lang === "pt" && (
                            <FormField
                                control={form.control}
                                name="title.pt"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("group_title")}</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder={t("drinks_upgrade")}
                                                {...field}
                                                value={field.value ?? ""}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        {/* Optional group name (backend 24 Nov 2026), under the title. */}
                        {lang === "en" && (
                            <FormField
                                control={form.control}
                                name="name.en"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("addon_group_name")}</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder={t("addon_group_name_placeholder")}
                                                {...field}
                                                value={field.value ?? ""}
                                                aria-invalid={nameIsTaken || undefined}
                                            />
                                        </FormControl>
                                        {nameIsTaken && (
                                            <p role="alert" className="text-sm text-destructive" data-testid="addon-name-taken">
                                                {t("addon_group_name_taken")}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-500">{t("addon_group_name_hint")}</p>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                        {lang === "pt" && (
                            <FormField
                                control={form.control}
                                name="name.pt"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>{t("addon_group_name")}</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder={t("addon_group_name_placeholder")}
                                                {...field}
                                                value={field.value ?? ""}
                                                aria-invalid={nameIsTaken || undefined}
                                            />
                                        </FormControl>
                                        {nameIsTaken && (
                                            <p role="alert" className="text-sm text-destructive" data-testid="addon-name-taken">
                                                {t("addon_group_name_taken")}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-500">{t("addon_group_name_hint")}</p>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}

                        <FormField
                            control={form.control}
                            name="minSelectable"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("min_select")}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            min={0}
                                            step={1}
                                            {...field}
                                            value={Number.isNaN(field.value) ? "" : field.value}
                                            onKeyDown={blockInvalidNumberKeys}
                                            onChange={(e) =>
                                                field.onChange(parseNonNegativeInt(e.target.value))
                                            }
                                            onBlur={() => {
                                                if (Number.isNaN(field.value)) field.onChange(0);
                                                field.onBlur();
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="maxSelectable"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{t("max_select")}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            min={1}
                                            step={1}
                                            {...field}
                                            value={Number.isNaN(field.value) ? "" : field.value}
                                            onKeyDown={blockInvalidNumberKeys}
                                            onChange={(e) =>
                                                field.onChange(parseNonNegativeInt(e.target.value))
                                            }
                                            onBlur={() => {
                                                if (Number.isNaN(field.value)) field.onChange(1);
                                                field.onBlur();
                                            }}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* ── One price for the whole group (0 = all free) ── */}
                        <div className="space-y-1">
                            <Label htmlFor="addon-group-price" className="font-medium">
                                {t("addon_group_price")}
                            </Label>
                            <Input
                                id="addon-group-price"
                                type="number"
                                min={0}
                                step="0.01"
                                value={groupPrice}
                                placeholder="0.00"
                                onKeyDown={blockInvalidNumberKeys}
                                onChange={(e) => changeGroupPrice(e.target.value)}
                            />
                            <p className="text-xs text-gray-500">{t("addon_group_price_help")}</p>
                        </div>

                        {/* Food | Drinks: VAT and SDR for every option (back on 1 Dec 2026). */}
                        <fieldset className="space-y-2">
                            <legend className="mb-2 font-medium">{t("product_kind_label")}</legend>
                            <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1" role="radiogroup" aria-label={t("product_kind_label")}>
                                {(["FOOD", "DRINK"] as const).map((kind) => {
                                    const Icon = kind === "FOOD" ? UtensilsCrossed : CupSoda;
                                    const selected = currentKind === kind;
                                    return (
                                        <button
                                            key={kind}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            disabled={missingRate(kind)}
                                            onClick={() => pickKind(kind)}
                                            className={cn(
                                                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                                                selected ? "bg-[#DC3173] text-white" : "text-gray-600 hover:bg-gray-50",
                                            )}
                                        >
                                            <Icon className="h-4 w-4" aria-hidden />
                                            {t(kind === "FOOD" ? "product_kind_food" : "product_kind_drink")}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="text-xs text-gray-500">{t("addon_kind_help")}</p>
                            {(["FOOD", "DRINK"] as const).filter(missingRate).map((kind) => (
                                <p key={kind} className="text-xs text-amber-700">
                                    {t("product_kind_missing_rate").replace("{rate}", String(KIND_SETTINGS[kind].rate))}
                                </p>
                            ))}
                        </fieldset>

                        {/* ── Options ── */}
                        <div className="space-y-3">
                            {/* The title stays in view while scrolling a long list
                                of options — the dialog itself scrolls (p-6). */}
                            <div
                                className="sticky -top-6 z-10 -mx-6 border-y border-gray-100 bg-white/95 px-6 py-2 backdrop-blur"
                                data-testid="addon-options-for"
                            >
                                <p className="text-xs text-gray-500">{t("addon_options_for")}</p>
                                <p className="truncate font-semibold text-gray-900">
                                    {watchedTitle.trim() || (
                                        <span className="font-normal italic text-gray-400">{t("addon_no_title_yet")}</span>
                                    )}
                                    <span className="ml-1 font-normal text-gray-400">({fields.length})</span>
                                </p>
                            </div>
                            <label className="flex cursor-pointer items-start gap-2 py-1">
                                <Checkbox
                                    checked={sortAz}
                                    onCheckedChange={(checked) => toggleSort(checked === true)}
                                    className="mt-0.5 data-[state=checked]:border-[#DC3173] data-[state=checked]:bg-[#DC3173]"
                                />
                                <span className="space-y-0.5">
                                    <span className="block text-sm font-medium">{t("addon_sort_az")}</span>
                                    <span className="block text-xs text-gray-500">
                                        {t(isNewGroup ? "addon_sort_az_help_create" : "addon_sort_az_help_edit")}
                                    </span>
                                </span>
                            </label>

                            {optionsRootError && (
                                <p data-form-error className="text-sm text-destructive">{t(optionsRootError)}</p>
                            )}

                            {/* existing + new options (all editable) */}
                            {fields.length > 0 && (
                                <div className="space-y-2">
                                    {fields.map((f, index) => {
                                        const opt = (options[index] ?? f) as TOptionForm;
                                        return (
                                            <OptionCard
                                                key={f.id}
                                                form={form}
                                                index={index}
                                                option={opt}
                                                error={(errors.options as any)?.[index]}
                                                taxes={taxes}
                                                lang={L}
                                                t={t}
                                                // saved options are deleted from the list page (with confirmation)
                                                onRemove={opt.sku ? undefined : () => remove(index)}
                                                // Create and edit (edit saves it with the reorder
                                                // endpoint, 5 Dec 2026). Moving turns A→Z off.
                                                onMoveUp={index > 0 ? () => { setSortAz(false); move(index, index - 1); } : undefined}
                                                onMoveDown={index < fields.length - 1 ? () => { setSortAz(false); move(index, index + 1); } : undefined}
                                            />
                                        );
                                    })}
                                </div>
                            )}

                            {/* add a new option */}
                            <div className="space-y-3 rounded-xl border bg-gray-50 p-4">
                                <div className="space-y-2">
                                    <Label className="font-semibold">{t("option_name")}</Label>
                                    <Input
                                        value={draftName}
                                        onChange={(e) => setDraftName(e.target.value)}
                                        placeholder={t("add_an_option_name")}
                                        className="bg-white"
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                addDraftOption();
                                            }
                                        }}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="font-semibold">{t("option_price")}</Label>
                                    <Input
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        value={draftPrice}
                                        onKeyDown={blockInvalidNumberKeys}
                                        onChange={(e) => {
                                            const v = e.target.value;
                                            // never allow a negative price (0 is fine)
                                            setDraftPrice(v !== "" && parseFloat(v) < 0 ? "0" : v);
                                        }}
                                        onBlur={() => {
                                            if (draftPrice === "") setDraftPrice("0");
                                        }}
                                        placeholder={t("option_price")}
                                        className="bg-white"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="font-semibold">{t("option_tax")}</Label>
                                    <Select value={draftTax} onValueChange={setDraftTax}>
                                        <SelectTrigger className="w-full bg-white">
                                            <SelectValue placeholder={t("select_tax")} />
                                        </SelectTrigger>
                                        <SelectContent className="w-full">
                                            {taxes.map((tax) => (
                                                <SelectItem key={tax._id} value={tax._id}>
                                                    {tax.taxName?.[lang]} ({tax.taxRate}%)
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* SDR */}
                                <div className="space-y-3 border-t pt-3">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="space-y-1">
                                            <Label className="font-semibold">
                                                {t("container_deposit_sdr") || "Container deposit (SDR)"}
                                            </Label>
                                            <p className="text-xs text-gray-500">
                                                {t("sdr_description") ||
                                                    "For bottles and cans. Customers pay this deposit per container, on top of the price:"}{" "}
                                                <span className="font-semibold text-gray-700">
                                                    +{formatEuro(SDR_DEPOSIT_PER_CONTAINER)}
                                                </span>
                                            </p>
                                        </div>
                                        <Switch
                                            checked={draftSdr}
                                            onCheckedChange={setDraftSdr}
                                            className="data-[state=checked]:bg-[#DC3173]"
                                        />
                                    </div>
                                </div>

                                <div className="text-right">
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={addDraftOption}
                                        className="bg-[#DC3173] hover:bg-[#B02458]"
                                    >
                                        {t("add_option")}
                                    </Button>
                                </div>
                            </div>
                        </div>

                        {/* Submit */}
                        <div className="pt-4">
                            <Button
                                type="submit"
                                className="w-full text-white"
                                style={{ background: PRIMARY }}
                                disabled={isSubmitting || nameIsTaken}
                            >
                                {isCloneMode ? t("addon_clone") : isCreateMode ? t("create") : t("update")}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}