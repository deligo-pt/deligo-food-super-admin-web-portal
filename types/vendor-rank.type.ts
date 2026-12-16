// Vendor ranks, the terms a vendor signs, and POS charges.
// Shapes follow FRONTEND_VENDOR_RANKS_AND_AGREEMENT_GUIDE.md (sections 3.1, 3.4, 3.5, 3.8).

export type TCommissionBasis = "BEFORE_VAT" | "AFTER_VAT";

export type TVendorRank = {
  _id: string;
  /** 1-10 chars of A-Z0-9_. Cannot change after create. */
  code: string;
  name: string;
  /** 0-75 (%). */
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  /** 0-100 (%). */
  minProductDiscount: number;
  /** Goes up when rate, basis or minimum change. */
  revision: number;
  isActive: boolean;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type TVendorRankCreatePayload = {
  code: string;
  name: string;
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  minProductDiscount: number;
  isActive?: boolean;
};

/** At least one field; `code` cannot be changed. */
export type TVendorRankUpdatePayload = Partial<
  Omit<TVendorRankCreatePayload, "code">
>;

/** Present on a PATCH that changed terms of a rank held by approved vendors. */
export type TRankReissue = {
  vendorCount: number;
  queued: number;
};

export type TVendorRankUpdateResult = TVendorRank & { reissue?: TRankReissue };

/** What binds the vendor: written only when it signs. */
export type TAgreedTerms = {
  rankCode: string;
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  minProductDiscount: number;
  agreementId?: string;
  termsRevision?: number;
  effectiveAt?: string;
};

/** New terms waiting for the vendor's signature. */
export type TPendingAgreement = {
  agreementId: string;
  rankCode: string;
  commissionRate: number;
  commissionBasis: TCommissionBasis;
  minProductDiscount: number;
};

export type TOnboardingStep =
  | "DOCUMENT_SUBMISSION"
  | "PENDING_ADMIN_APPROVAL"
  | "PENDING_AGREEMENT_SIGNATURE"
  | "COMPLETED";

export type TRankAgreementAction = "ISSUED" | "RESTORED" | "UNCHANGED";

export type TAssignRankResult = {
  _id: string;
  userId: string;
  previousRankId: string | null;
  /** Only for an approved vendor (or one blocked after approval). */
  agreement?: { action: TRankAgreementAction; agreementId?: string };
};

// ---------------- POS rental ----------------

export type TPosRentalSettings = {
  isEnabled?: boolean;
  /** Default 2.50 */
  weeklyFee?: number;
  /** Default 23 */
  vatRate?: number;
  /** 1-60, default 10 */
  installmentCount?: number;
  /** > 0, default 15 */
  monthlyInstallmentFee?: number;
  /** Default 0 */
  installmentVatRate?: number;
  /** Set by the server when isEnabled goes on. */
  enabledAt?: string | null;
};

export type TPosChargeType = "RENTAL" | "INSTALLMENT";
export type TPosChargeStatus = "DUE" | "PARTIAL" | "PAID" | "WAIVED";

export type TPosChargeCollection = {
  amount: number;
  baseAmount: number;
  vatAmount: number;
  collectedAt: string;
  payoutId?: string;
};

export type TPosCharge = {
  _id: string;
  /** Populated on the admin list. */
  vendorId:
    | string
    | {
        _id: string;
        userId: string;
        name?: { firstName?: string; lastName?: string };
        businessDetails?: { businessName?: string };
      };
  chargeType: TPosChargeType;
  /** YYYY-MM-DD: the Monday charged, or the first Monday of the month. */
  weekStart: string;
  installmentNumber?: number;
  installmentCount?: number;
  baseAmount: number;
  vatRate: number;
  vatAmount: number;
  totalAmount: number;
  collectedAmount: number;
  status: TPosChargeStatus;
  collections: TPosChargeCollection[];
  waivedAmount?: number;
  waivedAt?: string;
  waiveReason?: string;
  createdAt?: string;
};
