/**
 * Import v2 (plan §9): a one-language file becomes products with defaults
 * and both languages, before anything is sent to the server.
 *
 *   pnpm verify:sheet-import   (super admin copy, plan.md §9.5)
 *
 * No token, no network: `/api/translate` is a stub.
 */

import { register } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

// productSheet.ts imports ./importCategories without ".ts" (Import v3); add it under bare Node.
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
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const sheet = await import(join(root, "utils/productSheet.ts"));
const { translateSheet, batchTexts, TRANSLATE_MAX_TEXTS } = await import(join(root, "utils/sheetTranslate.ts"));
const { translationErrorCode } = await import(join(root, "utils/translation/requestTranslations.ts"));

let passed = 0;
let failed = 0;
function check(name, condition, detail) {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name}${detail === undefined ? "" : `  → ${detail}`}`);
  }
}
const section = (title) => console.log(`\n${title}`);
const J = JSON.stringify;
const csvFile = (text, name = "products.csv") => new File([text], name, { type: "text/csv" });

// A translator stub: "X" → "X [pt]" (or "[en]"), recording every request.
function stub(answer) {
  const calls = [];
  const send = async (request) => {
    calls.push(request);
    if (answer) return answer(request, calls.length);
    return { ok: true, translations: request.texts.map((t) => `${t} [${request.targetLang.toLowerCase()}]`) };
  };
  return { send, calls };
}

const EN_FILE = [
  "group_key,name,description,category,tax_rate,price,variation_name,option_label,option_price",
  ",Coca-Cola 330ml,,Drinks,23,1.50,,,",
  "PIZZA-01,Margherita,Tomato and mozzarella,Pizzas,13,,Size,Medium,9.50",
  "PIZZA-01,,,,,,Size,Large,12.00",
  ",Pepperoni,,Pizzas,13,,Size,Large,13.00",
  ",Pepperoni,,Pizzas,13,,Size,Medium,10.00",
].join("\n");

section("1. Reading a one-language file");
{
  const read = await sheet.readSimpleSheet(csvFile(EN_FILE), "en", { isRestaurant: true });
  const [cola, margherita, pepperoni] = read.products;
  check("three products (group_key and same-name rows merge)", read.products.length === 3, read.products.length);
  check("rows counted", read.rowCount === 5, read.rowCount);
  check("name went to English", cola.nameEn === "Coca-Cola 330ml" && cola.namePt === "", J([cola.nameEn, cola.namePt]));
  check("description went to English", margherita.descriptionEn === "Tomato and mozzarella");
  check("variation + options in English", margherita.variations[0].nameEn === "Size" && margherita.variations[0].options.map((o) => o.labelEn).join() === "Medium,Large");
  check("no group_key: adjacent same name + variation merge", pepperoni.variations[0].options.length === 2);
  check("status defaults to ACTIVE", read.products.every((p) => p.status === "ACTIVE"));
  check("SDR defaults to off", read.products.every((p) => p.sdrApplicable === "false" && p.sdrContainerCount === ""));
}
{
  const PT_FILE = [
    "name,category,tax_rate,price,variation_name,option_label,option_price",
    "Bitoque,Pratos,13,,Tamanho,Pequeno,8",
    "Bitoque,Pratos,13,,Tamanho,Grande,11",
  ].join("\n");
  const read = await sheet.readSimpleSheet(csvFile(PT_FILE), "pt");
  const [p] = read.products;
  check("PT file: one product (grouped by the Portuguese name)", read.products.length === 1, read.products.length);
  check("PT file: text in Portuguese, English empty", p.namePt === "Bitoque" && p.nameEn === "" && p.variations[0].namePt === "Tamanho");
  check("PT file: options grouped by the Portuguese variation name", p.variations.length === 1 && p.variations[0].options.length === 2);
}
{
  const OLD = [
    "name_en,name_pt,category,tax_rate,price,status,sdr_applicable,sdr_container_count",
    "Water,Água,Drinks,23,1,INACTIVE,true,2",
    "Juice,,Drinks,23,2,,false,3",
  ].join("\n");
  const read = await sheet.readSimpleSheet(csvFile(OLD), "pt");
  const [water, juice] = read.products;
  check("old full file: both languages kept", water.nameEn === "Water" && water.namePt === "Água");
  check("old full file: INACTIVE and SDR from the file kept", water.status === "INACTIVE" && water.sdrApplicable === "true" && water.sdrContainerCount === "2");
  check("old full file: SDR count dropped when SDR is off", juice.sdrContainerCount === "" && juice.status === "ACTIVE");
}
{
  const both = sheet.localiseSimpleRows([{ name: "Plain", name_pt: "Já escrito" }], "pt")[0];
  check("a filled language column wins over the plain one", both.name_pt === "Já escrito" && !("name" in both), J(both));
  const missing = await sheet.readSimpleSheet(csvFile("name,price\nTea,1"), "en");
  // Import v3 (D4): tax_rate may be left out — an empty VAT follows the category's type.
  check("missing category reported (tax_rate optional since Import v3)", J(missing.missingColumns) === J(["category"]) && missing.products.length === 0, J(missing.missingColumns));
  const empty = await sheet.readSimpleSheet(csvFile("name,category,tax_rate\n"), "en");
  check("header-only file: no products, no missing columns", empty.products.length === 0 && empty.missingColumns.length === 0);
}
{
  const shop = await sheet.readSimpleSheet(
    csvFile("name,category,tax_rate,price,stock_quantity,variation_name,option_label,option_price,option_stock\nShirt,Clothes,23,,,Size,M,10,5"),
    "en",
    { isRestaurant: true },
  );
  check("restaurant: stock dropped", shop.products[0].variations[0].options[0].stock === "");
  const store = await sheet.readSimpleSheet(
    csvFile("name,category,tax_rate,price,stock_quantity\nSoap,Home,23,2,40"),
    "en",
  );
  check("shop: stock kept", store.products[0].stockQuantity === "40");
  check("template: restaurant has no stock columns", !sheet.simpleTemplateColumns(true).some((c) => c.includes("stock")));
  check("template: no _pt/_en, status or sdr", !sheet.simpleTemplateColumns(false).some((c) => /_(en|pt)$|status|sdr/.test(c)));
}

section("2. Translating");
{
  const read = await sheet.readSimpleSheet(csvFile(EN_FILE), "en", { isRestaurant: true });
  const { send, calls } = stub();
  const progress = [];
  const out = await translateSheet(read.products, "en", send, { onProgress: (d, t) => progress.push(`${d}/${t}`) });
  const [cola, margherita, pepperoni] = out.products;
  check("one request for a small file", calls.length === 1, calls.length);
  check("EN → PT", calls[0].sourceLang === "EN" && calls[0].targetLang === "PT");
  check("repeated texts sent once (Size, Medium, Large, Pepperoni)", calls[0].texts.length === new Set(calls[0].texts).size && out.sent === 7, J(calls[0].texts));
  check("names filled", cola.namePt === "Coca-Cola 330ml [pt]" && pepperoni.namePt === "Pepperoni [pt]");
  check("description filled", margherita.descriptionPt === "Tomato and mozzarella [pt]");
  check("variations + options filled", margherita.variations[0].namePt === "Size [pt]" && margherita.variations[0].options[1].labelPt === "Large [pt]");
  check("empty description stays empty", cola.descriptionPt === "" && cola.descriptionEn === "");
  check("nothing missing, no error", out.missing.length === 0 && out.error === null);
  check("input not changed", read.products[0].namePt === "");
  check("progress reported", J(progress) === J(["0/1", "1/1"]), J(progress));

  const { rows } = sheet.flattenNestedStateToCsvRows(out.products, { isRestaurant: true });
  check("final file rows have both names, ACTIVE, SDR false", rows[0].name_en && rows[0].name_pt && rows[0].status === "ACTIVE" && rows[0].sdr_applicable === "false", J(rows[0]));
}
{
  const products = [
    { ...sheet.emptyProduct(), nameEn: "Both", namePt: "Ambos" },
    { ...sheet.emptyProduct(), nameEn: "", namePt: "Só português" },
  ];
  const { send, calls } = stub();
  const out = await translateSheet(products, "en", send);
  check("texts in both languages are not sent", !calls.some((c) => c.texts.includes("Both")));
  check("a text only in the other language is translated PT → EN", calls[0].sourceLang === "PT" && out.products[1].nameEn === "Só português [en]");
  const none = stub();
  await translateSheet([{ ...sheet.emptyProduct(), nameEn: "A", namePt: "B" }], "en", none.send);
  check("nothing to translate: no request", none.calls.length === 0);
}
{
  const many = Array.from({ length: 120 }, (_, i) => ({ ...sheet.emptyProduct(), nameEn: `Item ${i}` }));
  const { send, calls } = stub();
  const out = await translateSheet(many, "en", send);
  check(`batches of ≤ ${TRANSLATE_MAX_TEXTS}`, calls.length === 3 && calls.every((c) => c.texts.length <= TRANSLATE_MAX_TEXTS), J(calls.map((c) => c.texts.length)));
  check("all 120 translated", out.translated === 120 && out.products[119].namePt === "Item 119 [pt]");
  const long = batchTexts(Array.from({ length: 6 }, () => "x".repeat(4500)));
  check("≤ 20,000 characters per request", long.every((b) => b.join("").length <= 20000) && long.length === 2, J(long.map((b) => b.length)));
}
{
  const many = Array.from({ length: 120 }, (_, i) => ({ ...sheet.emptyProduct(), nameEn: `Item ${i}` }));
  const { send, calls } = stub((request, n) =>
    n === 2 ? { ok: false, code: "QUOTA_EXCEEDED" } : { ok: true, translations: request.texts.map((t) => `${t}!`) },
  );
  const out = await translateSheet(many, "en", send);
  check("quota: stops after the failing batch", calls.length === 2, calls.length);
  check("quota: first batch kept", out.products[0].namePt === "Item 0!");
  check("quota: the rest listed as missing", out.missing.length === 70 && out.missing[0].field === "namePt", out.missing.length);
  check("quota: error code surfaced", out.error === "QUOTA_EXCEEDED");
}
{
  const waits = [];
  const { send, calls } = stub((request, n) =>
    n === 1 ? { ok: false, code: "RATE_LIMITED" } : { ok: true, translations: request.texts.map((t) => `${t}!`) },
  );
  const out = await translateSheet([{ ...sheet.emptyProduct(), nameEn: "Tea" }], "en", send, {
    wait: async (ms) => { waits.push(ms); },
  });
  check("429: waits a minute and retries", waits.length === 1 && waits[0] > 60000 && calls.length === 2 && out.products[0].namePt === "Tea!");
}
{
  const { send } = stub(() => { throw new Error("network"); });
  const p = { ...sheet.emptyProduct(), nameEn: "Tea", variations: [{ nameEn: "Size", namePt: "", options: [{ labelEn: "Big", labelPt: "", price: "1", stock: "" }] }] };
  const out = await translateSheet([p], "en", send);
  check("network error: never throws", out.error === "UNAVAILABLE");
  check("missing uses editor paths", J(out.missing.map((m) => m.field)) === J(["namePt", "v0.namePt", "v0.o0.labelPt"]), J(out.missing.map((m) => m.field)));
  check("missing cells stay empty (not copied)", out.products[0].namePt === "");
}
{
  const controller = new AbortController();
  const many = Array.from({ length: 120 }, (_, i) => ({ ...sheet.emptyProduct(), nameEn: `Item ${i}` }));
  const { send, calls } = stub((request) => {
    controller.abort();
    return { ok: true, translations: request.texts };
  });
  let aborted = false;
  try {
    await translateSheet(many, "en", send, { signal: controller.signal });
  } catch (e) {
    aborted = e?.name === "AbortError";
  }
  check("cancel: stops between batches", aborted && calls.length === 1, J({ aborted, calls: calls.length }));
}

section("3. The simple template");
{
  const pt = sheet.simpleTemplateCsv({ lang: "pt", isRestaurant: true, taxRates: [23, 13, 6, 0] });
  const file = csvFile(pt);
  const read = await sheet.readSimpleSheet(file, "pt", { isRestaurant: true });
  check("template starts with a BOM (Excel reads accents)", pt.charCodeAt(0) === 0xfeff);
  check("PT template reads back as 2 products in Portuguese", read.products.length === 2 && read.products[1].variations[0].namePt === "Tamanho", J(read.products.map((p) => p.namePt)));
  check("CSV template: drink 23 % in Refrigerantes, pizza 13 % in Pizzas", J(read.products.map((p) => [p.category, p.taxRate])) === J([["Refrigerantes", "23"], ["Pizzas", "13"]]), J(read.products.map((p) => [p.category, p.taxRate])));
  check("CSV template: category_type gives the file's categories", J(read.categories.map((c) => [c.name, c.type])) === J([["Refrigerantes", "DRINKS"], ["Pizzas", "FOOD"]]), J(read.categories));
  const mixed = await sheet.readSimpleSheet(csvFile("name,category,category_type,tax_rate,price\nA,Wraps,Food,,2\nB,BURGERS,,23,3\nC,Wraps,Food,,4\nD,Shakes,Snack,,5"), "en");
  check("CSV: only typed rows list a category, once each; a bad type is kept to fix", J(mixed.categories.map((c) => [c.name, c.type, c.row])) === J([["Wraps", "FOOD", 2], ["Shakes", "", 5]]), J(mixed.categories));
  const plain = await sheet.readSimpleSheet(csvFile("name,category,tax_rate,price\nA,BURGERS,23,2"), "en");
  check("CSV without category_type: no file categories", plain.categories.length === 0 && plain.products.length === 1);
  const en = sheet.simpleTemplateCsv({ lang: "en", isRestaurant: false });
  check("EN shop template has stock columns and an English example", /stock_quantity/.test(en) && /Orange juice/.test(en));
}

section("4. Review helpers");
{
  const p = {
    ...sheet.emptyProduct(),
    nameEn: "Tea",
    descriptionPt: "Chá verde",
    variations: [{ nameEn: "Size", namePt: "", options: [{ labelEn: "Big", labelPt: "", price: "1", stock: "" }] }],
  };
  check("sheetText reads product, variation and option cells",
    sheet.sheetText(p, "nameEn") === "Tea" && sheet.sheetText(p, "descriptionPt") === "Chá verde" &&
    sheet.sheetText(p, "v0.nameEn") === "Size" && sheet.sheetText(p, "v0.o0.labelEn") === "Big");
  check("sheetText: unknown paths are undefined", sheet.sheetText(p, "v3.namePt") === undefined && sheet.sheetText(p, "price") === undefined && sheet.sheetText(p, "labelEn") === undefined);
  check("otherLanguagePath", sheet.otherLanguagePath("v0.o1.labelPt") === "v0.o1.labelEn" && sheet.otherLanguagePath("nameEn") === "namePt");
  const q = sheet.withSheetText(sheet.withSheetText(p, "v0.o0.labelPt", "Grande"), "namePt", "Chá");
  check("withSheetText writes and copies", q.variations[0].options[0].labelPt === "Grande" && q.namePt === "Chá" && p.namePt === "" && p.variations[0].options[0].labelPt === "");
  check("withSheetText: unknown path leaves the product", sheet.withSheetText(p, "v9.namePt", "x") === p);

  const list = [{ ...p, status: "ACTIVE", sdrApplicable: "false" }, sheet.emptyProduct()];
  const on = sheet.applyToAllProducts(list, { status: "INACTIVE", sdr: { on: true, containers: " 2 " } });
  check("set for all: status + SDR on with count", on[0].status === "INACTIVE" && on[0].sdrApplicable === "true" && on[0].sdrContainerCount === "2");
  check("set for all: blank rows untouched", on[1] === list[1]);
  const off = sheet.applyToAllProducts(on, { sdr: { on: false } });
  check("set for all: SDR off clears the count, status kept", off[0].sdrApplicable === "false" && off[0].sdrContainerCount === "" && off[0].status === "INACTIVE");
}

console.log("\nAdmin route errors → reason (plan.md §9.5)");
check("DeepL 456 in the message → QUOTA_EXCEEDED", translationErrorCode(500, { success: false, message: "DeepL Translation Failed (456): Quota exceeded" }) === "QUOTA_EXCEEDED");
check("DeepL 429 in the message → RATE_LIMITED", translationErrorCode(500, { message: "DeepL Translation Failed (429): Too many requests" }) === "RATE_LIMITED");
check("a route that sends a code keeps it", translationErrorCode(503, { code: "UNAUTHORIZED" }) === "UNAUTHORIZED");
check("anything else → UNAVAILABLE", translationErrorCode(500, { message: "fetch failed" }) === "UNAVAILABLE" && translationErrorCode(502, null) === "UNAVAILABLE");

section("5. One name is enough (plan §12)");
{
  const ctx = { categoryNames: new Set(["drinks"]), taxRates: new Set([23]), isRestaurant: true };
  const base = { ...sheet.emptyProduct(), category: "Drinks", taxRate: "23", price: "2.5" };
  const errs = (p) => sheet.validateSheetProduct(p, ctx);
  check("English only: no name error", !errs({ ...base, nameEn: "Cola" }).namePt && !errs({ ...base, nameEn: "Cola" }).nameEn);
  check("Portuguese only: no name error", J(errs({ ...base, namePt: "Água" })) === "{}", J(errs({ ...base, namePt: "Água" })));
  const none = errs(base);
  check("no name at all: both cells marked", none.nameEn === "sheet_err_name_one" && none.namePt === "sheet_err_name_one", J(none));
  check("a filled side still needs 2 characters", errs({ ...base, namePt: "A" }).namePt === "sheet_err_min2");
  const sized = {
    ...base,
    price: "",
    nameEn: "Pizza",
    variations: [
      { nameEn: "", namePt: "Tamanho", options: [{ labelEn: "", labelPt: "Média", price: "9", stock: "" }, { labelEn: "Large", labelPt: "", price: "12", stock: "" }] },
      { nameEn: "", namePt: "", options: [{ labelEn: "", labelPt: "", price: "1", stock: "" }] },
    ],
  };
  const e = errs(sized);
  check("variation and options in one language: fine", !e["v0.nameEn"] && !e["v0.namePt"] && !e["v0.o0.labelEn"] && !e["v0.o1.labelPt"], J(e));
  check("empty variation and option: both sides marked", e["v1.nameEn"] === "sheet_err_name_one" && e["v1.o0.labelPt"] === "sheet_err_name_one", J(e));
  const dupVar = errs({ ...sized, variations: [sized.variations[0], { ...sized.variations[0] }] });
  check("Portuguese-only duplicate group is caught on the PT cell", dupVar["v1.namePt"] === "sheet_err_variation_duplicate", J(dupVar));
  const twice = sheet.validateSheet([{ ...base, namePt: "Água" }, { ...base, namePt: "água" }], ctx);
  check("same Portuguese-only name twice: marked on PT", [...twice.values()].every((x) => x.namePt === "sheet_err_name_twice"), J([...twice.values()]));

  const texts = sheet.oneLanguageTexts([sized, { ...base, nameEn: "Both", namePt: "Ambos", descriptionPt: "Fresca" }]);
  check(
    "oneLanguageTexts lists the empty side of each one-language text",
    J(texts.map((x) => x.field)) === J(["namePt", "v0.nameEn", "v0.o0.labelEn", "v0.o1.labelPt", "descriptionEn"]),
    J(texts.map((x) => x.field)),
  );
  const same = sheet.fillOtherLanguage([sized]);
  const s0 = same.products[0];
  check(
    "fillOtherLanguage copies the written text across",
    same.filled === 4 && s0.namePt === "Pizza" && s0.variations[0].nameEn === "Tamanho" && s0.variations[0].options[1].labelPt === "Large" && sized.namePt === "",
    J([same.filled, s0.namePt, s0.variations[0].nameEn]),
  );
  check("after filling, nothing is one-language", sheet.oneLanguageTexts(same.products).length === 0);
  const { csv } = sheet.productsToCsv(same.products, { isRestaurant: true });
  check("the generated file carries both languages", /Pizza,Pizza/.test(csv) && csv.includes("Tamanho,Tamanho"), csv.split("\n")[1]);
}

section("6. One box per text + the converter (plan §12)");
{
  const p0 = { ...sheet.emptyProduct(), nameEn: "Old", namePt: "Velho" };
  const w = sheet.writeText(p0, "name", "Água");
  check("typing a name keeps it, clears the old translation, marks detect", w.nameEn === "Água" && w.namePt === "" && w.detect === true, J(w));
  const wpt = sheet.writeText({ ...p0, lang: "pt" }, "description", "Fresca");
  check("a Portuguese product keeps typed text on its PT side", wpt.descriptionPt === "Fresca" && wpt.descriptionEn === "", J(wpt));
  check("shownText prefers the product's language", sheet.shownText("Water", "Água", "pt") === "Água" && sheet.shownText("Water", "Água") === "Water" && sheet.shownText("", "Água") === "Água");

  const pasted = sheet.pasteIntoSheet([sheet.emptyProduct()], { clientId: "x", column: "name" }, "Sopa\tDRINKS\t23\t3\nTea\tDRINKS\t23\t2", true);
  check(
    "pasting: one name column, then category, VAT, price; marked detect",
    pasted.products.length === 2 && pasted.products[0].nameEn === "Sopa" && pasted.products[0].category === "DRINKS" && pasted.products[0].price === "3" && pasted.products.every((p) => p.detect),
    J(pasted.products.map((p) => [p.nameEn, p.category, p.taxRate, p.price])),
  );
  check("no status column in the grid paste", !sheet.pasteColumns(true).includes("status") && sheet.pasteColumns(false).length === 6);

  const detectCalls = [];
  const detect = async (texts) => {
    detectCalls.push(texts);
    return {
      ok: true,
      results: texts.map((t) =>
        t === "Água" ? { from: "pt", en: "Water", pt: "Água" } : t === "Large" ? { from: "en", en: "Large", pt: "Grande" } : { from: "en", en: t, pt: `${t} (pt)` },
      ),
    };
  };
  const sendCalls = [];
  const send = async (r) => (sendCalls.push(r), { ok: true, translations: r.texts.map((x) => `${x}*`) });
  const typedPt = { ...sheet.emptyProduct(), nameEn: "Água", detect: true, variations: [{ nameEn: "Size", namePt: "", options: [{ labelEn: "Large", labelPt: "", price: "2", stock: "" }] }] };
  const fromFile = { ...sheet.emptyProduct(), namePt: "Sumo", lang: "pt" };
  const out = await translateSheet([typedPt, fromFile], "pt", send, { detect });
  const a = out.products[0];
  check("detected Portuguese name lands on the PT side, English fills EN", a.namePt === "Água" && a.nameEn === "Water", J([a.nameEn, a.namePt]));
  check("detected English option gets its Portuguese", a.variations[0].options[0].labelPt === "Grande" && a.variations[0].nameEn === "Size", J(a.variations));
  check("after converting: shown in the name's language, no longer marked", a.lang === "pt" && !a.detect, J([a.lang, a.detect]));
  check("file products still go the known way (PT → EN), typed ones to detection", sendCalls.length === 1 && sendCalls[0].sourceLang === "PT" && J(sendCalls[0].texts) === J(["Sumo"]) && detectCalls.length === 1, J([sendCalls, detectCalls]));
  check("nothing missing", out.missing.length === 0 && out.translated === 4, J(out));

  const down = await translateSheet([{ ...typedPt }], "en", send, { detect: async () => ({ ok: false, code: "QUOTA_EXCEEDED" }) });
  check("converter down: texts reported missing, product stays marked", down.missing.length === 3 && down.error === "QUOTA_EXCEEDED" && down.products[0].detect === true, J(down.missing));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
