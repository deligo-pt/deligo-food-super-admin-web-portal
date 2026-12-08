/**
 * Import v3 (import-categories-plan.md, 8 Dec 2026): the Categories sheet.
 *
 * An Excel import file may start with a sheet of categories, one per row:
 * `category_name` and `type` (Food | Drinks). There is no "active" column: a
 * new category is always created active. At import the new ones are created
 * first (one request each, through the same call as "Add category"), then the
 * products are uploaded as before, so no backend change is needed.
 *
 * Decisions (plan §6): new ones go at the end in sheet order (D1); a name the
 * vendor already has is reused and keeps its own type (D2), even when it is
 * switched off, with a warning (D3); a product without VAT takes it from its
 * category's type (D4); at most 50 new categories per file (D5).
 *
 * No React, no network: `pnpm verify:import-categories` runs it under Node.
 */

import { KIND_SETTINGS } from "./productKind";
import type { TSheetProduct } from "./productSheet";

export type TCategoryType = "FOOD" | "DRINKS";

/** A category written in the file (or edited in the editor's panel). */
export type TFileCategory = {
  /** Stable id for the panel; never sent. */
  key: string;
  /** The name, in the file's language. */
  name: string;
  /** "" when the cell is empty or not Food / Drinks. */
  type: TCategoryType | "";
  /** The type cell as written, for the "not Food or Drinks" message. */
  rawType: string;
  /** The row in the sheet (2 = the first one under the header); 0 when added in the editor. */
  row: number;
  /** Created by an import that then stopped: it exists now. */
  created?: boolean;
};

/** One of the vendor's categories, as the import page gets them. */
export type TKnownCategory = {
  nameEn: string;
  namePt: string;
  /** Missing means active (older callers). */
  isActive?: boolean;
  classification?: TCategoryType | null;
};

/** D5: new categories one file may create. */
export const MAX_NEW_CATEGORIES = 50;

/** Names are matched ignoring case and repeated spaces. */
export const categoryKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

/* ---------- reading the sheet ---------- */

const FOOD_WORDS = new Set(["food", "foods", "comida", "comidas", "alimento", "alimentos", "alimentação", "alimentacao"]);
const DRINK_WORDS = new Set(["drink", "drinks", "bebida", "bebidas"]);

/** "Food", "comida", "DRINKS", "Bebida"… → FOOD / DRINKS; anything else → "". */
export function parseCategoryType(raw: string): TCategoryType | "" {
  const v = categoryKey(raw);
  if (FOOD_WORDS.has(v)) return "FOOD";
  if (DRINK_WORDS.has(v)) return "DRINKS";
  return "";
}

/** Column names the sheet may use (headers are lower-cased, spaces → "_"). */
const NAME_COLUMNS = ["category_name", "category", "name", "categoria", "nome_da_categoria", "nome"];
const TYPE_COLUMNS = ["type", "tipo", "category_type"];

const pick = (row: Record<string, string>, columns: string[]) => {
  for (const c of columns) if (c in row) return (row[c] ?? "").trim();
  return "";
};

/** Does a sheet with these (normalised) headers look like the Categories sheet? */
export function looksLikeCategorySheet(headers: string[]): boolean {
  const has = new Set(headers);
  return NAME_COLUMNS.some((c) => has.has(c)) && TYPE_COLUMNS.some((c) => has.has(c)) && !has.has("tax_rate") && !has.has("price");
}

/** Is this the Categories sheet by its tab name (EN / PT)? */
export const isCategorySheetName = (name: string) => /^\s*(categor(y|ies)|categorias?)\s*$/i.test(name);
/** Is this the Products sheet by its tab name (EN / PT)? */
export const isProductSheetName = (name: string) => /^\s*(products?|produtos?|items?|itens|artigos?)\s*$/i.test(name);

let keyCounter = 0;
export const newCategoryKey = () => `c${Date.now().toString(36)}${(keyCounter++).toString(36)}`;

/**
 * The Categories sheet's rows → categories. Empty rows are skipped; the same
 * name twice with the same type is kept once. The same name with two types is
 * kept twice, so the panel can show the conflict.
 */
export function readFileCategories(rows: Record<string, string>[]): TFileCategory[] {
  const out: TFileCategory[] = [];
  rows.forEach((row, i) => {
    const name = pick(row, NAME_COLUMNS);
    const rawType = pick(row, TYPE_COLUMNS);
    if (!name && !rawType) return;
    const type = parseCategoryType(rawType);
    const same = out.find((c) => categoryKey(c.name) === categoryKey(name) && c.type === type);
    if (name && same) return;
    out.push({ key: newCategoryKey(), name, type, rawType, row: i + 2 });
  });
  return out;
}

/* ---------- against the vendor's categories ---------- */

export function findKnownCategory(name: string, known: TKnownCategory[]): TKnownCategory | undefined {
  const key = categoryKey(name);
  if (!key) return undefined;
  return known.find((c) => [c.nameEn, c.namePt].some((n) => n && categoryKey(n) === key));
}

export type TCategoryState =
  | { kind: "new" }
  | {
      kind: "exists";
      known: TKnownCategory | null;
      /** D2: the vendor's category has another type (or none); it is kept. */
      typeDiffers: boolean;
      /** D3: switched off; reused, its products won't show to customers. */
      inactive: boolean;
    };

export function categoryState(c: TFileCategory, known: TKnownCategory[]): TCategoryState {
  const match = findKnownCategory(c.name, known);
  if (!match) return c.created ? { kind: "exists", known: null, typeDiffers: false, inactive: false } : { kind: "new" };
  return {
    kind: "exists",
    known: match,
    typeDiffers: !!c.type && (match.classification ?? null) !== c.type,
    inactive: match.isActive === false,
  };
}

/** Categories that Import will create, in sheet order (D1). */
export function categoriesToCreate(cats: TFileCategory[], known: TKnownCategory[]): TFileCategory[] {
  return cats.filter((c) => categoryKey(c.name) && categoryState(c, known).kind === "new");
}

/**
 * Problems, keyed by `key` → translation key. Empty when Import may go on.
 * A new category needs a name (2+ characters) and a type; a name may appear
 * once; at most MAX_NEW_CATEGORIES new ones.
 */
export function validateFileCategories(cats: TFileCategory[], known: TKnownCategory[]): Map<string, string> {
  const errors = new Map<string, string>();
  const seen = new Set<string>();
  let newCount = 0;
  for (const c of cats) {
    const key = categoryKey(c.name);
    const state = categoryState(c, known);
    if (!key) errors.set(c.key, "import_cat_err_name");
    else if (key.length < 2) errors.set(c.key, "sheet_err_min2");
    else if (seen.has(key)) errors.set(c.key, "import_cat_err_twice");
    else if (c.rawType.trim() && !c.type) errors.set(c.key, "import_cat_err_type_unknown");
    else if (state.kind === "new" && !c.type) errors.set(c.key, "import_cat_err_type");
    if (key) seen.add(key);
    if (state.kind === "new" && ++newCount > MAX_NEW_CATEGORIES && !errors.has(c.key)) {
      errors.set(c.key, "import_cat_err_too_many");
    }
  }
  return errors;
}

/**
 * The type a product's category gives it: the vendor's own category's type
 * when it has the name (D2), else the type written in the file.
 */
export function typeForCategory(name: string, cats: TFileCategory[], known: TKnownCategory[]): TCategoryType | null {
  const match = findKnownCategory(name, known);
  if (match) return match.classification ?? null;
  const fromFile = cats.find((c) => categoryKey(c.name) === categoryKey(name));
  return fromFile?.type || null;
}

/**
 * D4: a product whose VAT cell is empty takes it from its category's type
 * (Food 13 %, Drinks 23 % with the SDR deposit on), when that rate is one of
 * the vendor's. A VAT the file gives is never changed.
 */
export function fillVatFromCategoryType(
  products: TSheetProduct[],
  typeOf: (category: string) => TCategoryType | null,
  taxRates: number[],
): { products: TSheetProduct[]; filled: number } {
  let filled = 0;
  const next = products.map((p) => {
    if (p.taxRate.trim() || !p.category.trim()) return p;
    const type = typeOf(p.category);
    if (!type) return p;
    const settings = KIND_SETTINGS[type === "FOOD" ? "FOOD" : "DRINK"];
    if (!taxRates.includes(settings.rate)) return p;
    filled++;
    return {
      ...p,
      taxRate: String(settings.rate),
      sdrApplicable: settings.sdr ? "true" : p.sdrApplicable,
    };
  });
  return { products: next, filled };
}

/** A category renamed in the panel: the products that used the old name follow. */
export function renameCategoryInProducts(products: TSheetProduct[], from: string, to: string): TSheetProduct[] {
  const key = categoryKey(from);
  if (!key) return products;
  return products.map((p) => (categoryKey(p.category) === key ? { ...p, category: to } : p));
}

/** Adds a second file's categories after the first one's; a name already there is kept once. */
export function mergeFileCategories(current: TFileCategory[], added: TFileCategory[]): TFileCategory[] {
  const have = new Set(current.map((c) => `${categoryKey(c.name)}|${c.type}`));
  return [...current, ...added.filter((c) => !have.has(`${categoryKey(c.name)}|${c.type}`))];
}
