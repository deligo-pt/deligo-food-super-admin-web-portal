import { TPosRentalSettings } from "@/types/vendor-rank.type";

export type TGlobalSettings = {
  _id?: string;

  // Delivery Pricing
  delivery: {
    baseCharge: number;
    minCharge: number;
    maxCharge: number;
    freeAbove: number;
    maxDistanceKm: number;
    chargePerKm: number;
    distanceThresholdKm: number;
    chargePerKmBeyondThreshold?: number;
    vatRate: number;
  };

  // Commission & VAT
  commission: {
    platformPercent: number;
    platformVatRate: number;
    fleetManagerPercent: number;
    // deliveryPartnerPercent: number;
    // vendorVatPercent: number;
    serviceCharge: number;
    serviceChargeVatRate: number;
  };

  // Order Rules & Automation
  order: {
    minAmount: number;
    maxAmount: number;
    maxItemsPerOrder: number;
    autoCancelUnacceptedMinutes: number;
    autoMarkDeliveredMinutes: number;
    // workable
    nearestVendorRadiusKm: number;
    cancelTimeLimitMinutes: number;
    autoAcceptTimeoutMinutes: number;
    autoDispatchLeadMinutes: number;
    preparationExtensionMinutes: number;
    /** Missing until it is saved for the first time. */
    defaultPreparationTimeMinutes?: number;
    pickupRadiusMeters?: number;
    etaMinutesPerKm: number;
    etaBufferMinutes: number;
    smallOrderFee: {
      isEnabled: boolean;
      threshold: number;
      fee: number;
      isTaxable: boolean;
      taxPercentage: number;
    };
  };

  product: {
    defaultImageUrl?: string;
  };

  // Agreements
  agreement?: {
    deligoSignatureUrl?: string | null;
    deligoSignatoryName?: string | null;
    deligoSignatoryRole?: string | null;
    deligoCompanyStampUrl?: string | null;
  };

  activityLogRetention: {
    /** Months after which an ActivityLog document is moved to ActivityLogArchive. */
    archiveAfterMonths: number;
    /** Months after which an archived record is permanently deleted. */
    deleteAfterMonths: number;
    /** Max documents the retention job processes per batch. */
    batchSize: number;
  };

  // Loyalty & Rewards
  rewards: {
    customerOrderPoints: number;
    riderDeliveryPoints: number;
    vendorOrderPoints: number;
    referralPoints: { customer: number; rider: number; vendor: number };
    welcomeBonus: { customer: number; rider: number; vendor: number };
    pointsExpiryDays: number;
    maxRewardClaimsPerYear: number;
  };
  // rewards: {
  //   customerPointsPerEuro: number;
  //   riderPointsPerDelivery: number;
  //   referralPoints: number;
  //   newRiderWelcomeBonus: number;
  //   pointsExpiryDays: number;
  //   customerReferralMilestones: {
  //     friendsRequired: number;
  //     rewardType: "CASHBACK" | "FREE_MEAL" | "FREE_DELIVERY" | "CREDIT";
  //     rewardValue: number;
  //     minOrderAmountPerFriend: number;
  //   }[];
  // };

  // Security & System State
  system: {
    isPlatformLive: boolean;
    maintenanceMessage: string;
    isOfferEnabled: boolean;
    maxDiscountPercent: number;
    refundProcessingDays: number;
    otp: {
      enabled: boolean;
      length?: number;
      expiryMinutes: number;
    };
  };

  // ingredients order and delivery charges
  ingredientsOrder: {
    deliveryChargeInsideLisbon: number;
    deliveryChargeInsideLisbonVatRate: number;
    deliveryChargeOutsideLisbon: number;
    deliveryChargeOutsideLisbonVatRate: number;
    vatRate: number;
  };

  payout: {
    autoGenerate: boolean;
    payoutDays: (
      | "Sunday"
      | "Monday"
      | "Tuesday"
      | "Wednesday"
      | "Thursday"
      | "Friday"
      | "Saturday"
    )[];
    minPayoutAmount: number;
    payoutWindowDays: number;
  };

  // Meta
  meta: {
    updatedBy: unknown;
  };

  /** Enforce each vendor's signed minimum PERCENTAGE discount. Missing = false. */
  isMinProductDiscountEnabled?: boolean;

  /** POS rental / installments for main vendors. Missing = off. */
  posRental?: TPosRentalSettings;

  createdAt: Date;
  updatedAt: Date;
};
