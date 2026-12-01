import z from "zod";

export const globalSettingsSchema = z
  .object({
    // Delivery pricing
    deliveryChargePerKm: z
      .number("Delivery charge per km must be a number")
      .nonnegative("Delivery charge must be at least 0"),
    baseDeliveryCharge: z
      .number("Base delivery charge must be a number")
      .nonnegative("Base delivery charge must be at least 0"),
    distanceThresholdKm: z
      .number("Distance Threshold KM must be a number")
      .nonnegative("Distance Threshold KM must be at least 0"),
    chargePerKmBeyondThreshold: z.number().optional(),
    deliveryVatRate: z
      .number("Delivery VAT rate must be a number")
      .min(0, "Delivery VAT rate must be at least 0")
      .max(100, "Delivery VAT rate cannot be more than 100"),

    // Platform commission
    // platformCommissionPercent: z
    //   .number("Platform commission must be a number")
    //   .min(0, "Platform commission must be at least 0")
    //   .max(100, "Platform commission cannot be more than 100"),
    // platformVatRate: z
    //   .number("Platform VAT rate must be a number")
    //   .min(0, "Platform VAT rate must be at least 0")
    //   .max(100, "Platform VAT rate cannot be more than 100"),
    fleetManagerCommissionPercent: z
      .number("Fleet manager commission must be a number")
      .min(0, "Fleet manager commission must be at least 0")
      .max(100, "Fleet manager commission cannot be more than 100"),
    serviceCharge: z
      .number("Service charge must be a number")
      .nonnegative("Service charge must be at least 0"),
    serviceChargeVatRate: z
      .number("Service charge VAT Rate must be a number")
      .nonnegative("Service charge VAT Rate must be at least 0"),

    // Agreements
    deligoSignatureUrl: z.string().optional(),
    deligoSignatoryName: z.string().optional(),
    deligoSignatoryRole: z.string().optional(),
    deligoCompanyStampUrl: z.string().optional(),

    // Order rules
    customerNearestVendorRadiusKm: z
      .number("Customer nearest vendor radius must be a number")
      .positive("Customer nearest vendor radius must be greater than 0"),
    autoAcceptTimeoutMinutes: z
      .number("Order Auto Accept Timeout Minutes must be a number")
      .positive("Order Auto Accept Timeout Minutes must be greater than 0"),
    autoDispatchLeadMinutes: z
      .number("Order Auto Dispatch Lead Minutes must be a number")
      .positive("Order Auto Dispatch Lead Minutes must be greater than 0"),
    // preparationExtensionMinutes: z
    //   .number("Preparation Extension Minutes must be a number")
    //   .positive("Preparation Extension Minutes must be greater than 0"),
    pickupRadiusMeters: z.number().optional(),
    etaMinutesPerKm: z
      .number("Order ETA Minutes Per Km must be a number")
      .positive("Order ETA Minutes Per Km must be greater than 0"),
    etaBufferMinutes: z
      .number("Order ETA Buffer Minutes must be a number")
      .positive("Order ETA Buffer Minutes must be greater than 0"),
    // Optional: the settings have no value until it is saved for the first time.
    defaultPreparationTimeMinutes: z
      .number("Default Preparation Time must be a number")
      .int("Default Preparation Time must be a whole number")
      .positive("Default Preparation Time must be greater than 0")
      .optional(),
    smallOrderFeeEnabled: z.boolean(),
    smallOrderFeeThreshold: z
      .number("Threshold must be a number")
      .min(0, "Threshold cannot be negative")
      .max(10000, "Threshold cannot exceed 10,000"),
    smallOrderFeeAmount: z
      .number("Fee must be a number")
      .min(0, "Fee cannot be negative")
      .max(1000, "Fee cannot exceed 1,000"),
    smallOrderFeeIsTaxable: z.boolean(),
    smallOrderFeeTaxPercentage: z
      .number("Tax percentage must be a number")
      .min(0, "Tax percentage cannot be negative")
      .max(100, "Tax percentage cannot exceed 100"),

    // products
    defaultImageUrl: z.string().optional(),

    // activity logs retention
    archiveAfterMonths: z
      .number("Archive after months value must be a number")
      .min(1, "Archive after months value must be at least 1")
      .max(100, "Archive after months value cannot be more than 100"),
    deleteAfterMonths: z
      .number("Delete after months value must be a number")
      .min(1, "Delete after months value must be at least 1")
      .max(100, "Delete after months value cannot be more than 100"),
    batchSize: z
      .number("Batch Size value must be a number")
      .min(1, "Batch Size value must be at least 1")
      .max(500, "Batch Size value cannot be more than 100"),

    // Cancellation & automation
    cancelTimeLimitMinutes: z
      .number("Cancel time limit in minutes must be a number")
      .nonnegative("Cancel time limit in minutes must be at least 0"),

    // ingredients order and delivery charges
    deliveryChargeInsideLisbon: z
      .number("Delivery charge inside lisbon must be a number")
      .nonnegative("Delivery charge inside lisbon must be at least 0"),
    deliveryChargeInsideLisbonVatRate: z
      .number("Delivery charge VAT Rate inside lisbon must be a number")
      .nonnegative("Delivery charge VAT Rate inside lisbon must be at least 0"),
    deliveryChargeOutsideLisbon: z
      .number("Delivery charge outside lisbon must be a number")
      .nonnegative("Delivery charge outside lisbon must be at least 0"),
    deliveryChargeOutsideLisbonVatRate: z
      .number("Delivery charge VAT Rate outside lisbon must be a number")
      .nonnegative("Delivery charge VAT Rate outside lisbon must be at least 0"),

  })
// .refine(
//   (data) => {
//     if (data.orderOtpEnabled && data.otpLength === undefined) {
//       return false;
//     }
//     return true;
//   },
//   {
//     message: "OTP length is required",
//     path: ["otpLength"],
//   }
// )
// .refine(
//   (data) => {
//     if (data.orderOtpEnabled && data.otpExpiryMinutes === undefined) {
//       return false;
//     }
//     return true;
//   },
//   {
//     message: "OTP expiry is required",
//     path: ["otpExpiryMinutes"],
//   }
// )
// .refine(
//   (data) => {
//     if (data.orderOtpEnabled && data.otpLength !== undefined) {
//       if (data.otpLength < 4 || data.otpLength > 8) {
//         return false;
//       }
//       return true;
//     }
//     return true;
//   },
//   {
//     message: "OTP length must be between 4 and 8",
//     path: ["otpLength"],
//   }
// )
// .refine(
//   (data) => {
//     if (data.orderOtpEnabled && data.otpExpiryMinutes !== undefined) {
//       if (data.otpExpiryMinutes < 1) {
//         return false;
//       }
//       return true;
//     }
//     return true;
//   },
//   {
//     message: "OTP expiry must be at least 1 minute",
//     path: ["otpExpiryMinutes"],
//   }
// );
