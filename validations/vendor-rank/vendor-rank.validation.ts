import z from "zod";

// Field rules from FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md section 3.1.
const percent = (max: number, label: string) =>
  z
    .number({ message: `${label} is required` })
    .min(0, `${label} must be 0 or more`)
    .max(max, `${label} must be ${max} or less`);

export const vendorRankSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Code is required")
    .max(10, "Code must be 10 characters or less")
    .regex(/^[A-Za-z0-9_]+$/, "Use only letters, numbers and _"),
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be 100 characters or less"),
  commissionRate: percent(75, "Commission rate"),
  commissionBasis: z.enum(["BEFORE_VAT", "AFTER_VAT"]),
  minProductDiscount: percent(100, "Minimum discount"),
  isActive: z.boolean(),
});

export type TVendorRankForm = z.infer<typeof vendorRankSchema>;
