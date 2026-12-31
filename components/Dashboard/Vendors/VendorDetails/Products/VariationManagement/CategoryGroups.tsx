"use client";

/**
 * Variation Management, products grouped by category (5 Dec 2026). Each
 * category is a header with its product count that opens and closes; all are
 * open at first. Categories in A→Z order, "Uncategorized" last; inside a
 * category the products keep the list's own order (the page's sort).
 */

import { ChevronDown } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { useStore } from "@/store/store";
import type { TProduct } from "@/types/product.type";

const NONE = "__uncategorized__";

export default function CategoryGroups({
  products,
  renderProduct,
  t,
}: {
  products: TProduct[];
  renderProduct: (product: TProduct, index: number) => ReactNode;
  t: (key: string) => string;
}) {
  const { lang } = useStore();
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => {
    const byId = new Map<string, { id: string; name: string; products: TProduct[] }>();
    // A product shows under its main category and every extra one, like
    // Manage products (7 Dec 2026); it is still one product.
    for (const product of products) {
      const cats = [product.category, ...(product.additionalCategories ?? [])].filter(
        (cat, i, all) => cat?._id && all.findIndex((c) => c?._id === cat._id) === i,
      );
      for (const cat of cats.length ? cats : [undefined]) {
        const id = cat?._id || NONE;
        const name =
          id === NONE
            ? t("uncategorized")
            : cat?.name?.[lang as "en" | "pt"] || cat?.name?.en || cat?.name?.pt || t("uncategorized");
        if (!byId.has(id)) byId.set(id, { id, name, products: [] });
        byId.get(id)!.products.push(product);
      }
    }
    return [...byId.values()].sort((a, b) =>
      a.id === NONE ? 1 : b.id === NONE ? -1 : a.name.localeCompare(b.name, lang),
    );
  }, [products, lang, t]);

  return (
    <div className="space-y-6">
      {groups.map((group) => {
        const open = !closed[group.id];
        return (
          <section key={group.id} data-testid="variation-category">
            <button
              type="button"
              onClick={() => setClosed((prev) => ({ ...prev, [group.id]: open }))}
              aria-expanded={open}
              className="mb-3 flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 text-left shadow-sm transition-colors hover:bg-gray-50"
            >
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`shrink-0 text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`}
              />
              <span className="flex-1 truncate text-sm font-bold uppercase tracking-wide text-gray-900">
                {group.name}
              </span>
              <span className="shrink-0 rounded-full bg-[#DC3173]/10 px-2.5 py-0.5 text-xs font-semibold text-[#DC3173]">
                {group.products.length} {t(group.products.length === 1 ? "product_one" : "products_count")}
              </span>
            </button>
            {/* Indented about 0.5 cm, so it's clear which category they belong to. */}
            {open && <div className="ml-5 space-y-4">{group.products.map(renderProduct)}</div>}
          </section>
        );
      })}
    </div>
  );
}
