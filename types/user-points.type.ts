export type TPointsRole = "Customer" | "Vendor" | "DeliveryPartner";

export interface IUserPointsBalance {
  currentPoints: number;
  totalEarned: number;
  totalSpent: number;
  expiryDate?: string;
  updatedAt?: string;
}

export interface IReferralPerson {
  _id: string;
  userId: string;
  name: string;
  role: TPointsRole;
  status?: string;
  createdAt?: string;
}

export interface IUserClaim {
  _id: string;
  product: string;
  pointsSpent: number;
  cashAmount: number;
  status: string;
  createdAt: string;
}

/** A part that could not be loaded is null, so it is never shown as zero or empty. */
export interface IUserPointsResult {
  /** `row` is null when the user has no balance yet (0 points). */
  balance: { row: IUserPointsBalance | null } | null;
  /** `person` is null when the referrer no longer exists. */
  referrer: { person: IReferralPerson | null } | null;
  referrals: { total: number; people: IReferralPerson[] } | null;
  claims: { total: number; items: IUserClaim[] } | null;
}
