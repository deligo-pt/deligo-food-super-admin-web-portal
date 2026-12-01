/** Manage Variations: counts and the "with variations" filter, over the whole
 *  catalogue. The backend can't filter on "has variations". */

type WithVariations = {
  variations?: ({ options?: unknown[] | null } | null)[] | null;
};

export type TVariationSummary = {
  products: number;
  variations: number;
  options: number;
};

export function hasVariations(product: WithVariations | null | undefined): boolean {
  return (product?.variations?.length ?? 0) > 0;
}

export function summarizeVariations(products: readonly WithVariations[]): TVariationSummary {
  const summary: TVariationSummary = { products: products.length, variations: 0, options: 0 };
  for (const product of products) {
    const variations = product.variations ?? [];
    summary.variations += variations.length;
    for (const variation of variations) summary.options += variation?.options?.length ?? 0;
  }
  return summary;
}
