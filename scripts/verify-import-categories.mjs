/**
 * Import v3 (import-categories-plan.md C1–C2): the Categories sheet.
 * Template → read back, old files, Food/Drinks words, matching the vendor's
 * categories (D2/D3), checks (D5), VAT from the type (D4).
 *
 *   pnpm verify:import-categories
 */
import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

// The app imports siblings without ".ts"; add it under bare Node.
register(
  "data:text/javascript," +
    encodeURIComponent(`
export async function resolve(spec, ctx, next) {
  if (/^\\.\\.?\\//.test(spec) && !/\\.[cm]?[jt]s$/.test(spec)) {
    try { return await next(spec + ".ts", ctx); } catch {}
  }
  return next(spec, ctx);
}`),
  pathToFileURL("./"),
);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sheet = await import(join(root, "utils/productSheet.ts"));
const cats = await import(join(root, "utils/importCategories.ts"));
const XLSX = await import("xlsx");

let passed = 0, failed = 0;
const check = (name, ok, detail) => {
  if (ok) { passed++; console.log(`  PASS  ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail === undefined ? "" : `  → ${JSON.stringify(detail)}`}`); }
};
const fileOf = async (blob, name) => new File([await blob.arrayBuffer()], name);
const xlsxFile = (sheets, name = "test.xlsx") => {
  const book = XLSX.utils.book_new();
  for (const [tab, rows] of sheets) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), tab);
  return new File([XLSX.write(book, { bookType: "xlsx", type: "array" })], name);
};

console.log("\nC1 — template");
for (const lang of ["en", "pt"]) {
  const blob = await sheet.simpleTemplateXlsx({ lang, isRestaurant: true, taxRates: [23, 13, 6, 0] });
  const book = XLSX.read(await blob.arrayBuffer());
  const names = book.SheetNames;
  check(`${lang}: two sheets, Categories first`, names.length === 2 && cats.isCategorySheetName(names[0]) && cats.isProductSheetName(names[1]), names);
  const read = await sheet.readSimpleSheet(await fileOf(blob, "t.xlsx"), lang, { isRestaurant: true });
  check(`${lang}: reads back 2 categories, both typed`, read.categories.length === 2 && read.categories.every((c) => c.type), read.categories);
  check(`${lang}: reads back 2 products`, read.products.length === 2 && !read.missingColumns.length, read.products.length);
  const used = new Set(read.products.map((p) => cats.categoryKey(p.category)));
  check(`${lang}: products use the sheet-1 categories`, read.categories.every((c) => used.has(cats.categoryKey(c.name))));
  const vat = read.products.map((p) => p.taxRate).sort().join(",");
  check(`${lang}: example VAT follows the type (13 food, 23 drink)`, vat === "13,23", vat);
}
{
  const blob = await sheet.simpleTemplateXlsx({ lang: "en", isRestaurant: true, taxRates: [6, 0] });
  const read = await sheet.readSimpleSheet(await fileOf(blob, "t.xlsx"), "en", { isRestaurant: true });
  check("vendor without 13/23: the example uses the vendor's own rate", read.products.every((p) => p.taxRate === "6"), read.products.map((p) => p.taxRate));
}

console.log("\nC2 — reading files");
{
  const csv = new File(["name,category,tax_rate,price\nCola,DRINKS,23,2\n"], "old.csv");
  const read = await sheet.readSimpleSheet(csv, "en");
  check("old CSV: products only, no categories", read.products.length === 1 && read.categories.length === 0);
  const one = xlsxFile([["Sheet1", [["name", "category", "tax_rate", "price"], ["Cola", "DRINKS", "23", "2"]]]]);
  const r1 = await sheet.readSimpleSheet(one, "en");
  check("old one-sheet Excel: products only", r1.products.length === 1 && r1.categories.length === 0);
  const renamed = xlsxFile([
    ["Folha1", [["category_name", "type"], ["Sopas", "Comida"]]],
    ["Folha2", [["name", "category", "price"], ["Caldo verde", "Sopas", "4"]]],
  ]);
  const r2 = await sheet.readSimpleSheet(renamed, "pt");
  check("renamed tabs: categories found by their columns", r2.categories.length === 1 && r2.categories[0].type === "FOOD" && r2.products.length === 1, r2);
  check("no tax_rate column is fine now (D4)", r2.missingColumns.length === 0, r2.missingColumns);
  const swapped = xlsxFile([
    ["Produtos", [["name", "category", "price"], ["Água", "Bebidas frias", "1"]]],
    ["Categorias", [["category_name", "type"], ["Bebidas frias", "Bebidas"]]],
  ]);
  const r3 = await sheet.readSimpleSheet(swapped, "pt");
  check("tabs in the other order: found by name", r3.categories.length === 1 && r3.products.length === 1 && r3.products[0].nameEn === "" && r3.products[0].namePt === "Água", r3);
  const noName = xlsxFile([["Sheet1", [["category", "price"], ["x", "1"]]], ["Sheet2", [["a"], ["b"]]]]);
  const r4 = await sheet.readSimpleSheet(noName, "en");
  check("missing name column still reported", r4.missingColumns.includes("name"), r4.missingColumns);
}

console.log("\nC2 — Food / Drinks");
for (const [raw, want] of [["Food", "FOOD"], ["food ", "FOOD"], ["COMIDA", "FOOD"], ["Alimentação", "FOOD"], ["Drinks", "DRINKS"], ["drink", "DRINKS"], ["Bebida", "DRINKS"], ["bebidas", "DRINKS"], ["Snacks", ""], ["", ""]]) {
  check(`"${raw}" → ${want || "(none)"}`, cats.parseCategoryType(raw) === want, cats.parseCategoryType(raw));
}

console.log("\nC2 — against the vendor's categories");
const known = [
  { nameEn: "Burgers", namePt: "Hambúrgueres", isActive: true, classification: "FOOD" },
  { nameEn: "Drinks", namePt: "Bebidas", isActive: true, classification: null },
  { nameEn: "Old menu", namePt: "Menu antigo", isActive: false, classification: "FOOD" },
];
const rows = [
  { category_name: "Pizzas", type: "Food" },
  { category_name: "burgers", type: "Food" },
  { category_name: "Bebidas", type: "Drinks" },
  { category_name: "OLD MENU", type: "Food" },
  { category_name: "Pizzas", type: "Food" },
  { category_name: "Wraps", type: "Snack" },
  { category_name: "Salads", type: "" },
  { category_name: "Coffee", type: "Food" },
  { category_name: "coffee", type: "Drinks" },
  { category_name: "", type: "" },
  { category_name: "", type: "Food" },
];
const fc = cats.readFileCategories(rows);
const by = (name) => fc.find((c) => c.name === name);
check("blank row skipped, same name+type kept once", fc.length === 9 && fc.filter((c) => c.name === "Pizzas").length === 1, fc.map((c) => c.name));
check("sheet row numbers kept", by("Pizzas").row === 2 && by("Wraps").row === 7, [by("Pizzas").row, by("Wraps").row]);
check("new name → new", cats.categoryState(by("Pizzas"), known).kind === "new");
const burgers = cats.categoryState(by("burgers"), known);
check("existing (any case) → exists, same type", burgers.kind === "exists" && !burgers.typeDiffers && !burgers.inactive, burgers);
const drinks = cats.categoryState(by("Bebidas"), known);
check("existing by its PT name → exists; type differs (none) is noted (D2)", drinks.kind === "exists" && drinks.typeDiffers, drinks);
const old = cats.categoryState(by("OLD MENU"), known);
check("switched off → exists + inactive (D3)", old.kind === "exists" && old.inactive, old);
const errs = cats.validateFileCategories(fc, known);
check("type that isn't Food/Drinks → error", errs.get(by("Wraps").key) === "import_cat_err_type_unknown", errs.get(by("Wraps").key));
check("new without type → error", errs.get(by("Salads").key) === "import_cat_err_type", errs.get(by("Salads").key));
check("same name, two types → error on the 2nd", errs.get(by("coffee").key) === "import_cat_err_twice" && !errs.has(by("Coffee").key));
check("type but no name → error", errs.get(fc[fc.length - 1].key) === "import_cat_err_name");
check("existing ones never need a type", !errs.has(by("Bebidas").key) && !errs.has(by("burgers").key));
check("to create: only the new ones, in sheet order", cats.categoriesToCreate(fc, known).map((c) => c.name).join("|") === "Pizzas|Wraps|Salads|Coffee|coffee", cats.categoriesToCreate(fc, known).map((c) => c.name));
check("a category created by a stopped import counts as existing", cats.categoryState({ ...by("Pizzas"), created: true }, known).kind === "exists");

console.log("\nC2 — 50 new at most (D5)");
{
  const many = cats.readFileCategories(Array.from({ length: 52 }, (_, i) => ({ category_name: `Cat ${i + 1}`, type: "Food" })));
  const e = cats.validateFileCategories(many, known);
  check("51st and 52nd refused, first 50 fine", e.size === 2 && e.get(many[50].key) === "import_cat_err_too_many" && e.get(many[51].key) === "import_cat_err_too_many", e.size);
  const withOld = cats.readFileCategories([...Array.from({ length: 50 }, (_, i) => ({ category_name: `Cat ${i + 1}`, type: "Food" })), { category_name: "Burgers", type: "Food" }]);
  check("existing ones don't count toward the 50", cats.validateFileCategories(withOld, known).size === 0);
}

console.log("\nC2 — VAT from the type (D4)");
{
  const p = (category, taxRate = "") => ({ ...sheet.emptyProduct(), nameEn: "x", category, taxRate, sdrApplicable: "false" });
  const products = [p("Pizzas"), p("Bebidas"), p("Burgers"), p("Coffee", "6"), p("Unknown"), p("")];
  const fileCats = cats.readFileCategories([{ category_name: "Pizzas", type: "Food" }, { category_name: "Soft drinks", type: "Drinks" }, { category_name: "Bebidas", type: "Food" }]);
  const typeOf = (name) => cats.typeForCategory(name, fileCats, known);
  const { products: out, filled } = cats.fillVatFromCategoryType(
    [...products, p("Soft drinks")],
    typeOf,
    [23, 13, 6, 0],
  );
  check("new Food category → 13 %, SDR stays off", out[0].taxRate === "13" && out[0].sdrApplicable === "false", out[0]);
  check("existing category with no type keeps none (D2 beats the file's Food)", out[1].taxRate === "", out[1].taxRate);
  check("existing Food category → 13 %", out[2].taxRate === "13", out[2].taxRate);
  check("a VAT the file gives is kept", out[3].taxRate === "6", out[3].taxRate);
  check("unknown / empty category: nothing filled", out[4].taxRate === "" && out[5].taxRate === "");
  check("new Drinks category → 23 % and SDR on", out[6].taxRate === "23" && out[6].sdrApplicable === "true", out[6]);
  check("count of filled products", filled === 3, filled);
  const none = cats.fillVatFromCategoryType([p("Pizzas")], typeOf, [6, 0]);
  check("vendor without the rate: nothing filled", none.filled === 0 && none.products[0].taxRate === "");
}

console.log("\nC3 helpers");
{
  const products = [{ ...sheet.emptyProduct(), category: "pizzas" }, { ...sheet.emptyProduct(), category: "Burgers" }];
  const renamed = cats.renameCategoryInProducts(products, "Pizzas", "Pizza");
  check("rename follows the products (any case), others untouched", renamed[0].category === "Pizza" && renamed[1].category === "Burgers");
  const a = cats.readFileCategories([{ category_name: "Pizzas", type: "Food" }]);
  const b = cats.readFileCategories([{ category_name: "pizzas", type: "Food" }, { category_name: "Juice", type: "Drinks" }]);
  check("second file: repeated category kept once", cats.mergeFileCategories(a, b).map((c) => c.name).join("|") === "Pizzas|Juice");
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
