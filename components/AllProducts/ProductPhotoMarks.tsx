/**
 * The marks along the bottom-left of a product card's picture (5 Dec 2026):
 * SDR, a buy-and-reward offer ("2×1") and "Add-ons" — the same signs the
 * customer sees on the dish (customer app: ProductPhotoMarks.tsx; vendor panel has a copy): a red pill
 * with a yellow gift and a green "2×1", and a white "Add-ons" pill.
 *
 * All on the left, in one wrapping row, so they never meet the selection tick
 * on the bottom-right corner.
 */

import { Gift, SlidersHorizontal } from "lucide-react";
import type { TProduct } from "@/types/product.type";

const PILL = "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs shadow-sm";

/** "2×1" for buy 1 get 1, "4×3" for buy 3 get 1; null for anything else. */
export function buyAndRewardShort(badge: TProduct["promoBadge"]): string | null {
  if (badge?.type !== "BUY_AND_REWARD") return null;
  const n = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
  const buy = n(badge.buyQuantity);
  const reward = n(badge.rewardQuantity);
  if (buy && reward) return `${buy + reward}×${buy}`;
  return badge.badgeText?.trim() || null;
}

export default function ProductPhotoMarks({
  product,
  t,
}: {
  product: Pick<TProduct, "sdr" | "promoBadge" | "addonGroups">;
  t: (key: string) => string;
}) {
  const offer = buyAndRewardShort(product.promoBadge);
  const addons = (product.addonGroups?.length ?? 0) > 0;
  const sdr = product.sdr?.applicable === true;
  if (!offer && !addons && !sdr) return null;

  return (
    <div className="pointer-events-none absolute bottom-2 left-2 right-11 z-[2] flex flex-wrap items-center gap-1.5">
      {sdr && (
        <span
          className={`${PILL} pointer-events-auto font-medium bg-gray-100 text-gray-800`}
          title={t("sdr_container_deposit")}
        >
          SDR
        </span>
      )}
      {offer && (
        <span
          className={`${PILL} pointer-events-auto bg-red-700 font-extrabold`}
          title={product.promoBadge?.title || product.promoBadge?.badgeText || t("product_offer")}
        >
          <Gift size={13} strokeWidth={2.5} className="-ml-0.5 shrink-0 text-yellow-300" aria-hidden="true" />
          <span className="text-green-300">{offer}</span>
        </span>
      )}
      {addons && (
        <span className={`${PILL} bg-white/95 font-semibold text-[#DC3173]`}>
          <SlidersHorizontal size={12} strokeWidth={2.5} aria-hidden="true" />
          {t("product_has_addons")}
        </span>
      )}
    </div>
  );
}
