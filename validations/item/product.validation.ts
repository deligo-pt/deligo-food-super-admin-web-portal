import { validateLocalizedField } from "@/consts/validation.const";
import { z } from "zod";

const localizedTextSchema = z.object({
    en: z.string().optional(),
    pt: z.string().optional(),
});

export const productValidation = z.object({
    name: localizedTextSchema,

    description: localizedTextSchema,

    category: z
        .string()
        .min(2, "Category is a required field")
        .max(50, "Category must be at most 50 characters")
        .nonempty("Category is required"),

    additionalCategories: z.array(z.string().optional()).optional(),

    // images: z.array(z.string().optional()).optional(),
    image: z
        .string()
        .optional()
        .or(z.literal(""))
        .refine(
            (val) => {
                if (!val || val === "") return true; // optional
                // Accept only JPG / PNG / WEBP (case-insensitive)
                return /\.(jpe?g|png|webp)$/i.test(val);
            },
            {
                message: "Image must be JPG, PNG or WEBP",
            }
        ),

    // images: z
    //     .array(
    //         z
    //             .url("Each image must be a valid URL")
    //             .nonempty("Image URL is required"),
    //     )
    //     .min(1, "At least one image is required")
    //     .max(5, "No more than 5 images are allowed"),

    // NaN: empty, or not a price. Refused below, unless options set the price.
    price: z.union([z.number(), z.nan()]).optional(),

    discountType: z.enum(["PERCENTAGE", "FLAT"]),

    taxId: z.string().nonempty("Tax is required"),

    discount: z.number("number_invalid").min(0).max(100),

    quantity: z.number().optional(),

    unit: z.string().optional(),

    availabilityStatus: z.string().optional(),

    addonGroups: z.array(z.string()),

    variations: z.array(
        z.object({
            name: localizedTextSchema,
            options: z.array(
                z.object({
                    label: localizedTextSchema,
                    price: z.number().min(0),
                    stockQuantity: z.number().optional(),
                }),
            ),
        }),
    ),

    isFeatured: z.boolean().optional(),
    /** 2×1 switch: an offer, never sent to the product API. */
    isTwoForOne: z.boolean().optional(),

    sdrApplicable: z.boolean().optional(),

    //  Only required when sdrApplicable === true
    sdrContainerCount: z.number().min(1).optional(),

    isAvailableForPreOrder: z.boolean().optional(),

    isActive: z.boolean().optional(),

    businessTypeSlug: z.string(),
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

        if (data.variations.length === 0 && Number.isNaN(data.price)) {
            ctx.addIssue({ code: "custom", path: ["price"], message: "price_invalid" });
        }

        // Require container count when SDR is applicable
        if (data.sdrApplicable === true) {
            if (
                data.sdrContainerCount === undefined ||
                data.sdrContainerCount === null ||
                data.sdrContainerCount < 1
            ) {
                ctx.addIssue({
                    code: "custom",
                    path: ["sdrContainerCount"],
                    message: "Container count is required when SDR is applicable (minimum 1)",
                });
            }
        }
    })
    // .refine(
    //     (data) => {
    //         if (data.variations.length === 0 && !data.price) {
    //             return false;
    //         }
    //         return true;
    //     },
    //     {
    //         message: "Price is required",
    //         path: ["price"],
    //     },
    // )
    .refine(
        (data) => {
            if (data.variations.length === 0 && data.price && data.price < 0) {
                return false;
            }
            return true;
        },
        {
            message: "Price cannot be negative",
            path: ["price"],
        },
    )
    .refine(
        (data) => {
            if (
                data.businessTypeSlug !== "restaurant" &&
                data.variations.length === 0 &&
                !data.quantity
            ) {
                return false;
            }
            return true;
        },
        {
            message: "Quantity is required",
            path: ["quantity"],
        },
    )
    .refine(
        (data) => {
            if (
                data.businessTypeSlug !== "restaurant" &&
                data.variations.length === 0 &&
                data.quantity &&
                data.quantity < 0
            ) {
                return false;
            }
            return true;
        },
        {
            message: "Quantity cannot be negative",
            path: ["quantity"],
        },
    );

export const variationOptionValidation = z.object({
    label: localizedTextSchema,
    price: z.number("price_invalid").min(0, "Price must be at least 0"),
    stockQuantity: z.number().min(0, "Stock quantity must be at least 0"),
});

export const variationValidation = z.object({
    name: localizedTextSchema,
    options: z
        .array(variationOptionValidation)
        .min(1, "At least one option is required"),

    currentLang: z.enum(["en", "pt"]),

}).superRefine((data, ctx) => {
    validateLocalizedField(
        data.name,
        data.currentLang,
        ctx,
        ["name"],
        "Name is required"
    );
})
