"use client";

/**
 * Vendor details → Manage Products → View (3 Dec 2026): the customer-style
 * preview with the admin's actions in its footer — the full product page,
 * Copy to Branch, Edit and Delete.
 */

import { useRouter } from "next/navigation";
import { ExternalLink, PencilLine, SquaresSubtract, Trash2 } from "lucide-react";
import ProductCustomerPreview, {
  type TPreviewAddonGroup,
  type TPreviewProduct,
} from "@/components/AllProducts/CustomerPreview/ProductCustomerPreview";
import { getAddonGroupReq } from "@/services/dashboard/product/product.service";
import { getAllEffectiveSdrDeposits } from "@/services/dashboard/sdr-deposits/sdr-deposits.service";
import type { TProduct } from "@/types/product.type";

// Module-level, so the preview's add-on effect sees the same function each render.
const loadAddonGroup = async (id: string) =>
  ((await getAddonGroupReq(id))?.data as TPreviewAddonGroup | undefined) ?? null;
// The SDR amount per container in force (0 when SDR is off).
const loadDepositRate = async () => {
  const sdr = (await getAllEffectiveSdrDeposits())?.data as { isActive?: boolean; depositAmount?: number } | null;
  return sdr?.isActive === true && typeof sdr.depositAmount === "number" ? sdr.depositAmount : 0;
};

const BTN = "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors";

export default function AdminProductPreview({
  product,
  lang,
  t,
  onEdit,
  onDelete,
  onCopy,
  onClose,
}: {
  product: TProduct;
  lang: string;
  t: (key: string) => string;
  onEdit: (product: TProduct) => void;
  onDelete: (productId: string, type: string) => void;
  /** Opens Copy to Branch for this one product. */
  onCopy?: (productId: string) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const after = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <ProductCustomerPreview
      product={product as unknown as TPreviewProduct}
      lang={lang}
      t={t}
      loadAddonGroup={loadAddonGroup}
      loadDepositRate={loadDepositRate}
      onClose={onClose}
      actions={
        <>
          <button
            type="button"
            onClick={() => router.push(`/admin/all-products/${product.productId}`)}
            className={`${BTN} border-gray-300 text-gray-700 hover:bg-gray-50`}
          >
            <ExternalLink className="h-4 w-4" />
            {t("cpv_full_details")}
          </button>
          {onCopy && !product.isDeleted && (
            <button
              type="button"
              onClick={after(() => onCopy(String(product.productId)))}
              className={`${BTN} border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173]/5`}
            >
              <SquaresSubtract className="h-4 w-4" />
              {t("copy_to_branch")}
            </button>
          )}
          <button
            type="button"
            onClick={after(() => onEdit(product))}
            className={`${BTN} border-[#DC3173] bg-[#DC3173] text-white hover:bg-[#c02a64]`}
          >
            <PencilLine className="h-4 w-4" />
            {t("edit")}
          </button>
          {!product.isDeleted && (
            <button
              type="button"
              onClick={after(() => onDelete(product.productId, "soft"))}
              title={t("delete")}
              aria-label={t("delete")}
              className={`${BTN} border-red-500 text-red-500 hover:bg-red-50`}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </>
      }
    />
  );
}
