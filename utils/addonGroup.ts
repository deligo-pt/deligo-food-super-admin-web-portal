/**
 * Extras (add-on groups) — plan.md §11. Group price, Food | Drinks, A→Z
 * sort, duplicate titles, and the payloads for cloning a group or a
 * product's variations.
 *
 * Copied from the vendor panel (same file name). No React, no network:
 * `pnpm verify:addon-group` runs this under bare Node.
 */

import { KIND_SETTINGS, kindOfRate, taxIdForRate, type TProductKind } from "@/utils/productKind";

type TText = { en?: string; pt?: string };

/**
 * The languages of `text` that have something in them, or undefined when
 * none do. For an add-on group's optional `name`: the API rejects `""` and
 * `null`, and a language left out keeps what the server has (24 Nov 2026).
 */
export function presentText(text: TText | null | undefined): TText | undefined {
  const en = text?.en?.trim();
  const pt = text?.pt?.trim();
  if (!en && !pt) return undefined;
  return { ...(en ? { en } : {}), ...(pt ? { pt } : {}) };
}
type TLang = "en" | "pt";

/**
 * How the panel labels an add-on group: its `name` (the vendor's own label),
 * else its `title` (what customers see) — older groups have no name. Each in
 * `lang`, then the other language.
 */
export function groupLabel(group: { name?: TText; title?: TText } | null | undefined, lang: TLang): string {
  const other: TLang = lang === "en" ? "pt" : "en";
  return (
    group?.name?.[lang]?.trim() ||
    group?.name?.[other]?.trim() ||
    group?.title?.[lang]?.trim() ||
    group?.title?.[other]?.trim() ||
    ""
  );
}
type TTaxLike = { _id: string; taxRate: number; isActive?: boolean; isDeleted?: boolean };

/** An option as the group form holds it: `tax` is the VAT entry's id. */
export type TFormOption = {
  name: TText;
  price: number;
  tax: string;
  sku?: string;
  sdr: { applicable: boolean; containerCount: number };
};

/** The price every option shares; `undefined` when they differ or there are none. */
export function commonPrice(options: { price: number }[]): number | undefined {
  if (!options.length) return undefined;
  const first = Number(options[0].price);
  return options.every((option) => Number(option.price) === first) ? first : undefined;
}

/** The VAT id every option shares; "" when they differ or there are none. */
export function commonTax(options: { tax: string }[]): string {
  if (!options.length) return "";
  const first = options[0].tax;
  return options.every((option) => option.tax === first) ? first : "";
}

/** Whether every option carries the SDR deposit; `undefined` when they differ. */
export function commonSdr(options: { sdr?: { applicable?: boolean } }[]): boolean | undefined {
  if (!options.length) return undefined;
  const first = !!options[0].sdr?.applicable;
  return options.every((option) => !!option.sdr?.applicable === first) ? first : undefined;
}

/** Food or Drinks when every option has that kind's VAT; null otherwise. */
export function kindOfOptions(options: { tax: string }[], taxes: TTaxLike[] | undefined): TProductKind | null {
  if (!options.length) return null;
  const kinds = options.map((option) => {
    const rate = (taxes ?? []).find((tax) => tax._id === option.tax)?.taxRate;
    return kindOfRate(rate === undefined ? null : Number(rate));
  });
  return kinds.every((kind) => kind && kind === kinds[0]) ? kinds[0] : null;
}

/** Every option at this price. */
export function withPrice<T extends { price: number }>(options: T[], price: number): T[] {
  return options.map((option) => ({ ...option, price }));
}

/**
 * Every option set to Food (13%, no SDR) or Drinks (23%, SDR). Unchanged —
 * same array — when the vendor's tax list has no such rate.
 */
export function withKind<T extends { tax: string; sdr: { applicable: boolean; containerCount: number } }>(
  options: T[],
  kind: TProductKind,
  taxes: TTaxLike[] | undefined,
): T[] {
  const taxId = taxIdForRate(taxes, KIND_SETTINGS[kind].rate);
  if (!taxId) return options;
  return options.map((option) => ({
    ...option,
    tax: taxId,
    sdr: { applicable: KIND_SETTINGS[kind].sdr, containerCount: 1 },
  }));
}

/** A→Z by the name in `lang` (falling back to the other), Portuguese collation. */
export function sortByName<T extends { name: TText }>(options: T[], lang: TLang): T[] {
  const other: TLang = lang === "en" ? "pt" : "en";
  const label = (option: T) => (option.name?.[lang] || option.name?.[other] || "").trim();
  const collator = new Intl.Collator(lang === "pt" ? "pt-PT" : "en", { sensitivity: "base", numeric: true });
  return [...options].sort((a, b) => collator.compare(label(a), label(b)));
}

/** True when the options are already in A→Z order. */
export function isSortedByName(options: { name: TText }[], lang: TLang): boolean {
  const sorted = sortByName(options, lang);
  return sorted.every((option, index) => option === options[index]);
}

const normalizeTitle = (value: string | undefined) =>
  (value ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-PT");

/**
 * Whether another group of the vendor already has this title (case and
 * extra spaces ignored), in either language. `exceptId` is the group being
 * edited. No longer used by the forms: since 5 Dec 2026 titles may repeat
 * and the *name* is what must be unique (`nameTaken`).
 */
export function titleTaken(
  groups: { _id: string; title?: TText; isDeleted?: boolean }[],
  title: string,
  exceptId?: string,
): boolean {
  const wanted = normalizeTitle(title);
  if (!wanted) return false;
  return groups.some(
    (group) =>
      group._id !== exceptId &&
      group.isDeleted !== true &&
      (normalizeTitle(group.title?.en) === wanted || normalizeTitle(group.title?.pt) === wanted),
  );
}

/**
 * Whether another of the vendor's groups already has this `name` in `lang`
 * (trimmed, case-insensitive). Since 5 Dec 2026 the backend keeps a group's
 * name unique per vendor and answers a duplicate with 409
 * GROUP_ALREADY_EXISTS; the title may repeat. `exceptId` is the group being
 * edited. No name → never taken.
 */
export function nameTaken(
  groups: { _id: string; name?: TText; isDeleted?: boolean }[],
  name: string,
  lang: TLang,
  exceptId?: string,
): boolean {
  const wanted = normalizeTitle(name);
  if (!wanted) return false;
  return groups.some(
    (group) => group._id !== exceptId && group.isDeleted !== true && normalizeTitle(group.name?.[lang]) === wanted,
  );
}

/**
 * The SKU order to send to `PATCH /add-ons/:id/reorder-options` after an
 * edit, or null when the server already has it.
 *
 * `wanted` is the form's list, top to bottom: saved options carry their sku,
 * options added in this edit don't — they are matched to the server's new
 * skus by name. `saved` is the group as the server has it now. Every sku the
 * server has is sent once (the API refuses anything else), so any left over
 * — an inactive option the form didn't hold, say — keeps its place at the end.
 */
export function optionOrderToSave(
  wanted: { sku?: string; name: TText }[],
  saved: { sku?: string; name: TText }[],
  lang: TLang,
): string[] | null {
  const savedSkus = saved.map((option) => option.sku).filter((sku): sku is string => !!sku);
  const known = new Set(wanted.map((option) => option.sku).filter(Boolean));
  // Server options this edit added, by name, in the server's order.
  const fresh = saved.filter((option) => option.sku && !known.has(option.sku));
  const label = (text: TText) => normalizeTitle(text?.[lang] || text?.en || text?.pt);
  const order: string[] = [];
  for (const option of wanted) {
    if (option.sku) {
      if (savedSkus.includes(option.sku)) order.push(option.sku);
      continue;
    }
    const match = fresh.findIndex((candidate) => label(candidate.name) === label(option.name));
    if (match !== -1) order.push(fresh.splice(match, 1)[0].sku as string);
  }
  for (const sku of savedSkus) if (!order.includes(sku)) order.push(sku);
  return order.every((sku, index) => sku === savedSkus[index]) ? null : order;
}

/**
 * A renamed text in one language: the other language is kept only when the
 * text didn't change, so the translator fills it again.
 */
export function renamedText(previous: TText | undefined, next: string, lang: TLang): { en: string; pt: string } {
  const other: TLang = lang === "en" ? "pt" : "en";
  const trimmed = next.trim();
  return {
    [lang]: trimmed,
    [other]: trimmed === (previous?.[lang] ?? "").trim() ? previous?.[other] ?? "" : "",
  } as { en: string; pt: string };
}

type TGroupLike = {
  title?: TText;
  name?: TText;
  minSelectable: number;
  maxSelectable: number;
  options: {
    name: TText;
    price: number;
    tax: string | { _id: string };
    sdr?: { applicable?: boolean };
    isActive?: boolean;
  }[];
};

/**
 * The `create-group` body for a copy of `group`: new title, every option
 * copied without its `sku` (the backend makes new ones). `price` undefined
 * keeps each option's price; a number sets it on all of them.
 */
export function cloneGroupPayload(
  group: TGroupLike,
  options: { title: string; price?: number; sort: boolean; lang: TLang },
) {
  let copied = group.options.map((option) => ({
    name: { en: option.name?.en ?? "", pt: option.name?.pt ?? "" },
    price: options.price ?? Number(option.price),
    tax: typeof option.tax === "string" ? option.tax : option.tax?._id ?? "",
    sdr: { applicable: !!option.sdr?.applicable, containerCount: 1 },
  }));
  if (options.sort) copied = sortByName(copied, options.lang);
  return {
    title: renamedText(group.title, options.title, options.lang),
    // The copy keeps the original's name, when it has one.
    ...(presentText(group.name) ? { name: presentText(group.name) } : {}),
    minSelectable: group.minSelectable,
    maxSelectable: Math.min(group.maxSelectable, Math.max(copied.length, 1)),
    options: copied,
  };
}

type TVariationLike = {
  name: TText;
  options: { label: TText; price: number; stockQuantity?: number }[];
};

/**
 * The `manage-product-variations` bodies that copy a product's variations
 * onto another product, one per variation group. SKUs are left for the
 * backend; stock is 0 (it belongs to each product, and restaurants don't use it).
 */
export function cloneVariationsPayloads(variations: TVariationLike[] | undefined) {
  return (variations ?? [])
    .filter((variation) => variation.options?.length)
    .map((variation) => ({
      name: { en: variation.name?.en ?? "", pt: variation.name?.pt ?? "" },
      options: variation.options.map((option) => ({
        label: { en: option.label?.en ?? "", pt: option.label?.pt ?? "" },
        price: Number(option.price),
        stockQuantity: 0,
      })),
    }));
}

/**
 * The list with the item at `from` moved to `to` (a product's Extra groups
 * — customers see them in this order, plan.md §11.6). Out of range → the
 * same list, unchanged.
 */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * The first error of the add-on group form, top to bottom: which box it is in
 * and its message (a translation key, or plain text). `option` is the
 * position when it belongs to one of the options.
 */
export type TGroupFormError = { field: "title" | "name" | "min" | "max" | "options"; message: string; option?: number };

const firstMessage = (node: unknown): string | undefined => {
  if (!node || typeof node !== "object") return undefined;
  const { message } = node as { message?: unknown };
  if (typeof message === "string" && message) return message;
  for (const [key, child] of Object.entries(node)) {
    if (key === "ref") continue; // a DOM element, not an error
    const found = firstMessage(child);
    if (found) return found;
  }
  return undefined;
};

export function firstGroupError(errors: Record<string, unknown>): TGroupFormError | undefined {
  const boxes = [["title", "title"], ["name", "name"], ["minSelectable", "min"], ["maxSelectable", "max"]] as const;
  for (const [key, field] of boxes) {
    const message = firstMessage(errors[key]);
    if (message) return { field, message };
  }
  const options = errors.options;
  if (Array.isArray(options)) {
    for (let option = 0; option < options.length; option++) {
      const message = firstMessage(options[option]);
      if (message) return { field: "options", message, option };
    }
  }
  const message = firstMessage(options) ?? firstMessage(errors.optionTax);
  return message ? { field: "options", message } : undefined;
}
