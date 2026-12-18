import { validateLocalizedField } from "@/consts/validation.const";
import z from "zod";

const MAX_TEXT = 50;

const localizedTextSchema = z.object({
    en: z.string().optional(),
    pt: z.string().optional(),
});

/**
 * Length limit for the language on screen only. The other one is filled by the
 * translator and has no box to fix it in, so an error there would block saving
 * with nothing highlighted (18 Dec 2026).
 */
const checkLength = (
    value: { en?: string; pt?: string } | undefined,
    lang: "en" | "pt",
    ctx: z.RefinementCtx,
    path: (string | number)[],
) => {
    if ((value?.[lang]?.trim().length ?? 0) > MAX_TEXT) {
        ctx.addIssue({ code: "custom", path: [...path, lang], message: "addon_error_too_long" });
    }
};

export const createAddonOptionValidationSchema = z
    .object({
        name: localizedTextSchema,
        price: z.number("Price must be a number").min(0, "Price cannot be negative"),
        tax: z.string().nonempty("Tax is required"),

        currentLang: z.enum(["en", "pt"]),
    })
    .superRefine((data, ctx) => {
        validateLocalizedField(
            data.name,
            data.currentLang,
            ctx,
            ["name"],
            "Name is required"
        );
        checkLength(data.name, data.currentLang, ctx, ["name"]);
    });

/** One option inside a group. Existing options also carry _id / sku. */
const addonGroupOptionSchema = z.object({
    _id: z.string().optional(),
    sku: z.string().optional(),
    isActive: z.boolean().optional(),
    name: localizedTextSchema,
    price: z.number("Price must be a number").min(0, "Price cannot be negative"),
    tax: z.string().min(1, "addon_error_tax_required"),
    // only present when SDR is ON for this option
    sdr: z
        .object({
            applicable: z.boolean(),
            containerCount: z
                .number("Container count must be a number")
                .min(1, "Container count must be at least 1"),
        })
        .optional(),
});

export const createAddonGroupValidationSchema = z
    .object({
        title: localizedTextSchema,
        // Optional (24 Nov 2026); see presentText for what is sent.
        name: localizedTextSchema.optional(),

        minSelectable: z
            .number("Minimum selection must be a number")
            .int("Minimum selection must be a whole number")
            .min(0, "Minimum selection cannot be negative"),

        maxSelectable: z
            .number("Maximum selection must be a number")
            .int("Maximum selection must be a whole number")
            .min(1, "Maximum selection must be at least 1"),

        options: z
            .array(addonGroupOptionSchema)
            .min(1, "addon_error_no_options"),

        currentLang: z.enum(["en", "pt"]),
    })
    .superRefine((data, ctx) => {
        validateLocalizedField(
            data.title,
            data.currentLang,
            ctx,
            ["title"],
            "addon_error_title_required"
        );
        checkLength(data.title, data.currentLang, ctx, ["title"]);
        checkLength(data.name, data.currentLang, ctx, ["name"]);

        data.options.forEach((option, index) => {
            validateLocalizedField(
                option.name,
                data.currentLang,
                ctx,
                ["options", index, "name"],
                "addon_error_option_name_required"
            );
            checkLength(option.name, data.currentLang, ctx, ["options", index, "name"]);
        });
    })
    .refine((data) => data.minSelectable <= data.maxSelectable, {
        message: "addon_error_min_over_max",
        path: ["minSelectable"],
    })
    // skip when there are no options: that case already has its own error
    .refine(
        (data) => data.options.length === 0 || data.maxSelectable <= data.options.length,
        {
            message: "addon_error_max_over_options",
            path: ["maxSelectable"],
        }
    );