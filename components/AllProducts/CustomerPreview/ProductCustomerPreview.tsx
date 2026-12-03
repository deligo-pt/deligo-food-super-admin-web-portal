"use client";

/**
 * Products → View: the product as a customer sees it (3 Dec 2026).
 *
 * A read-only copy of the customer app's product popup
 * (`deligo-food-e-commerce-web-application/src/components/vendors/ProductDetailsModal.tsx`):
 * same layout, same prices (variation prices with the product's discount
 * applied, as the customer pays them), same add-on groups. Sizes and add-ons
 * can be picked to see the total change, but nothing can be ordered: where the
 * customer has "Add to cart", this panel's own actions go (`actions`).
 *
 * The same file lives in the vendor panel (`src/components/Dashboard/Products/CustomerPreview/`).
 * Keep the two in step.
 */

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { ChevronDown, Minus, Plus, Sparkles, Tag, UtensilsCrossed, X } from "lucide-react";

type TText = unknown; // a `{ en, pt }` bag or a plain string

export type TPreviewProduct = {
  name?: TText;
  description?: TText;
  image?: string;
  images?: string[];
  category?: { name?: TText } | string | null;
  pricing?: {
    price?: number;
    discount?: number;
    discountType?: string;
    taxRate?: number;
    finalPrice?: number;
    currency?: string;
  };
  sdr?: { applicable?: boolean; containerCount?: number; unitDeposit?: number; depositAmount?: number } | null;
  variations?: { name?: TText; options?: { label?: TText; price?: number; sku?: string }[] }[];
  addonGroups?: unknown[];
};

export type TPreviewAddonGroup = {
  _id: string;
  title?: TText;
  minSelectable?: number;
  maxSelectable?: number;
  isActive?: boolean;
  options?: {
    name?: TText;
    sku?: string;
    price?: number;
    isActive?: boolean;
    tax?: { taxRate?: number } | string | null;
    sdr?: { applicable?: boolean; containerCount?: number; unitDeposit?: number; depositAmount?: number } | null;
  }[];
};

type TOption = { group: string; label: string; price: number; sku: string };
type TGroup = {
  _id: string;
  title: string;
  min: number;
  max: number;
  options: { name: string; sku: string; price: number; taxRate: number; sdr: TPreviewProduct["sdr"] }[];
};

const DESCRIPTION_CLAMP_AT = 110;

const text = (value: TText, lang: string): string => {
  if (typeof value === "string") return value.trim();
  if (!value || typeof value !== "object") return "";
  const bag = value as Record<string, unknown>;
  for (const key of [lang, "en", "pt"]) {
    const found = bag[key];
    if (typeof found === "string" && found.trim()) return found.trim();
  }
  return "";
};

const money = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? n : 0);
const fmt = (amount: number, symbol: string) => `${amount.toFixed(2)} ${symbol}`;
const symbolOf = (currency?: string) => (!currency || currency.toUpperCase() === "EUR" ? "€" : currency);

/**
 * One unit's container deposit. Product data in this panel says only whether
 * SDR applies and how many containers (no amount), so the amount in force
 * (`GET /sdr-deposits/effective`) is passed in as `rate` and used when the item
 * carries none of its own.
 */
const depositOf = (sdr: TPreviewProduct["sdr"], rate = 0) => {
  if (sdr?.applicable !== true) return 0;
  const per = money(sdr.unitDeposit) || rate;
  if (per <= 0) return Math.max(0, money(sdr.depositAmount));
  const count = typeof sdr.containerCount === "number" && sdr.containerCount >= 1 ? sdr.containerCount : 1;
  return Math.round(per * count * 100) / 100;
};

const hasDiscount = (p: TPreviewProduct["pricing"]) =>
  money(p?.discount) > 0 && (p?.discountType === "FLAT" || p?.discountType === "PERCENTAGE");

/** The customer app's `applyProductDiscount`. */
const applyDiscount = (base: number, p: TPreviewProduct["pricing"]) => {
  if (!hasDiscount(p)) return base;
  return p?.discountType === "FLAT" ? Math.max(0, base - money(p.discount)) : base * (1 - money(p?.discount) / 100);
};

export default function ProductCustomerPreview({
  product,
  lang,
  t,
  loadAddonGroup,
  loadDepositRate,
  actions,
  onClose,
}: {
  product: TPreviewProduct;
  lang: string;
  t: (key: string) => string;
  /** GET /add-ons/:id — the product only carries the group ids. */
  loadAddonGroup: (id: string) => Promise<TPreviewAddonGroup | null>;
  /** The SDR deposit per container in force (0 when SDR is off). */
  loadDepositRate?: () => Promise<number>;
  /** This panel's buttons, where the customer's "Add to cart" is. */
  actions?: ReactNode;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<TOption | null>(null);
  const [descriptionOpen, setDescriptionOpen] = useState(false);
  const [groups, setGroups] = useState<TGroup[]>([]);
  const [addonsState, setAddonsState] = useState<"idle" | "loading" | "error">("idle");
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [depositRate, setDepositRate] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadDepositRate?.()
      .then((rate) => !cancelled && setDepositRate(money(rate)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [loadDepositRate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Add-on groups, in the order saved on the product; inactive groups and
  // options are left out, as the customer app does.
  useEffect(() => {
    const ids = (product.addonGroups ?? [])
      .map((g) => (typeof g === "string" ? g : (g as { _id?: string })?._id))
      .filter((id): id is string => !!id);
    if (!ids.length) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddonsState("loading");
    Promise.all(ids.map((id) => loadAddonGroup(id).catch(() => null)))
      .then((results) => {
        if (cancelled) return;
        const next = results
          .filter((g): g is TPreviewAddonGroup => !!g && g.isActive !== false)
          .map((g) => ({
            _id: g._id,
            title: text(g.title, lang),
            min: money(g.minSelectable),
            max: money(g.maxSelectable) || 1,
            options: (g.options ?? [])
              .filter((o) => o.isActive !== false)
              .map((o, i) => ({
                name: text(o.name, lang),
                sku: o.sku || `${g._id}-${i}`,
                price: money(o.price),
                taxRate: typeof o.tax === "object" && o.tax ? money(o.tax.taxRate) : 0,
                sdr: o.sdr,
              })),
          }))
          .filter((g) => g.options.length > 0);
        setGroups(next);
        setAddonsState(results.some((r) => r === null) && next.length === 0 ? "error" : "idle");
      });
    return () => {
      cancelled = true;
    };
  }, [product, lang, loadAddonGroup]);

  const pricing = product.pricing;
  const currency = symbolOf(pricing?.currency);
  const discounted = hasDiscount(pricing);

  const options = useMemo(
    () =>
      (product.variations ?? [])
        .map((v) => ({
          group: text(v.name, lang),
          options: (v.options ?? []).map((o, i) => ({
            group: text(v.name, lang),
            label: text(o.label, lang),
            price: money(o.price),
            sku: o.sku || `${i}`,
          })),
        }))
        .filter((g) => g.options.length > 0),
    [product, lang],
  );

  const unitPrice = selected
    ? applyDiscount(selected.price, pricing)
    : money(pricing?.finalPrice) || applyDiscount(money(pricing?.price), pricing);
  const originalPrice = selected ? selected.price : money(pricing?.price);
  const vatRate = money(pricing?.taxRate);

  const groupCount = (g: TGroup) => g.options.reduce((sum, o) => sum + (addonQty[o.sku] || 0), 0);
  const addonsSubtotal = groups.reduce((s, g) => s + g.options.reduce((x, o) => x + (addonQty[o.sku] || 0) * o.price, 0), 0);
  const addonsVat = groups.reduce(
    (s, g) =>
      s +
      g.options.reduce((x, o) => {
        const gross = (addonQty[o.sku] || 0) * o.price;
        return x + (gross - gross / (1 + o.taxRate / 100));
      }, 0),
    0,
  );
  const total = unitPrice + addonsSubtotal;
  const vatAmount = unitPrice - unitPrice / (1 + vatRate / 100) + addonsVat;
  const perItemDeposit = depositOf(product.sdr, depositRate);
  const deposit =
    perItemDeposit +
    groups.reduce(
      (s, g) => s + g.options.reduce((x, o) => x + (addonQty[o.sku] || 0) * depositOf(o.sdr, depositRate), 0),
      0,
    );

  const name = text(product.name, lang);
  const description = text(product.description, lang) || t("cpv_no_description");
  const category =
    (typeof product.category === "object" && product.category ? text(product.category.name, lang) : "") || t("cpv_product");
  const image = product.image || product.images?.[0];
  const percentLabel = pricing?.discountType === "PERCENTAGE" ? `${money(pricing?.discount)}%` : null;

  const requirement = (g: TGroup) => {
    if (g.min <= 0) return `${t("cpv_choose_up_to")} ${g.max}`;
    if (g.min >= g.max) return `${t("cpv_choose_exactly")} ${g.min}`;
    return `${t("cpv_choose_at_least")} ${g.min} · ${t("cpv_up_to")} ${g.max}`;
  };

  const inc = (g: TGroup, sku: string) => {
    if (groupCount(g) >= g.max) return;
    setAddonQty((prev) => ({ ...prev, [sku]: (prev[sku] || 0) + 1 }));
  };
  const dec = (sku: string) => setAddonQty((prev) => ({ ...prev, [sku]: Math.max(0, (prev[sku] || 0) - 1) }));
  const pick = (g: TGroup, sku: string) =>
    setAddonQty((prev) => {
      const was = (prev[sku] || 0) > 0;
      if (was && g.min > 0) return prev;
      const next = { ...prev };
      for (const o of g.options) delete next[o.sku];
      if (!was) next[sku] = 1;
      return next;
    });

  return (
    <div
      onClick={onClose}
      data-testid="customer-preview"
      className="fixed inset-0 z-[999] flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={name}
        className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] border bg-white shadow-2xl sm:max-h-[calc(100dvh-48px)] sm:max-w-[40rem] sm:rounded-[2rem]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200"
        >
          <X size={18} />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-6 p-4 pt-6 sm:p-6">
            {/* Header: picture beside the name */}
            <div className="flex items-start gap-4 pr-12">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 sm:h-28 sm:w-28">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt={name} className="h-full w-full object-cover" />
                ) : (
                  <UtensilsCrossed className="h-8 w-8 text-gray-300" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-1 text-green-700">
                  <UtensilsCrossed size={12} />
                  <span className="truncate text-xs font-bold uppercase tracking-wider">{category}</span>
                </div>
                <h2 className="text-xl font-bold leading-tight text-gray-900">{name}</h2>
                <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <p className="text-xl font-bold text-[#DC3173]">{fmt(unitPrice, currency)}</p>
                  {discounted && <p className="text-sm text-gray-400 line-through">{fmt(originalPrice, currency)}</p>}
                  {discounted && (
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#DC3173]">
                      <Tag size={12} className="fill-[#DC3173]/15" />
                      {t("cpv_save").replace("{amount}", fmt(originalPrice - unitPrice, currency))}
                      {percentLabel && ` (${t("cpv_percent_off").replace("{value}", percentLabel)})`}
                    </span>
                  )}
                </div>
                {perItemDeposit > 0 && (
                  <p className="mt-1 text-xs font-medium text-gray-500">
                    +{fmt(perItemDeposit, currency)} {t("cpv_deposit_per_item")}
                  </p>
                )}
              </div>
            </div>

            {/* Description: two lines until asked for more */}
            <div className="text-sm leading-6 text-gray-600">
              <p className={descriptionOpen ? "" : "line-clamp-2"}>{description}</p>
              {description.length > DESCRIPTION_CLAMP_AT && (
                <button
                  type="button"
                  onClick={() => setDescriptionOpen((o) => !o)}
                  className="mt-1 text-sm font-semibold text-[#DC3173]"
                >
                  {descriptionOpen ? t("cpv_show_less") : t("cpv_read_more")}
                </button>
              )}
            </div>

            {/* Variations: one option across all groups, as in the customer app */}
            {options.length > 0 && (
              <div className="space-y-4">
                {options.map((g) => (
                  <div key={g.group} role="radiogroup" aria-label={g.group}>
                    <h3 className="mb-2 text-sm text-gray-500">{g.group}</h3>
                    <div className="flex flex-col gap-2">
                      {g.options.map((o) => {
                        const on = selected?.group === o.group && selected?.label === o.label;
                        return (
                          <button
                            type="button"
                            key={`${o.group}-${o.sku}`}
                            role="radio"
                            aria-checked={on}
                            onClick={() => setSelected(on ? null : o)}
                            className={rowClass(on)}
                          >
                            <RadioDot checked={on} />
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{o.label}</span>
                            <span className="shrink-0 text-sm tabular-nums text-gray-500">
                              {fmt(applyDiscount(o.price, pricing), currency)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Add-ons */}
            {addonsState === "loading" && <div className="h-24 animate-pulse rounded-2xl bg-gray-100" />}
            {addonsState === "error" && <p className="text-sm text-red-600">{t("cpv_addons_failed")}</p>}
            {groups.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-[#DC3173]" />
                  <h3 className="text-base font-semibold text-gray-900">{t("cpv_customize")}</h3>
                </div>
                {groups.map((g) => {
                  const count = groupCount(g);
                  const single = g.max === 1;
                  const open = openGroups[g._id] ?? true;
                  return (
                    <div key={g._id} className="overflow-hidden rounded-2xl border border-red-400">
                      <button
                        type="button"
                        onClick={() => setOpenGroups((prev) => ({ ...prev, [g._id]: !open }))}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-3 bg-gray-50 px-4 py-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-gray-900">{g.title}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                                g.min > 0 ? "bg-[#DC3173]/10 text-[#DC3173]" : "bg-gray-200 text-gray-600"
                              }`}
                            >
                              {g.min > 0 ? t("cpv_required") : t("cpv_optional")}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-gray-500">{requirement(g)}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className={`text-xs font-semibold ${count > 0 ? "text-[#DC3173]" : "text-gray-500"}`}>
                            {count} / {g.max}
                          </span>
                          <ChevronDown size={18} className={`text-gray-500 transition-transform ${open ? "rotate-180" : ""}`} />
                        </span>
                      </button>
                      {open && (
                        <div className="flex flex-col gap-2 p-3">
                          {g.options.map((o) => {
                            const qty = addonQty[o.sku] || 0;
                            const optDeposit = depositOf(o.sdr, depositRate);
                            const label = (
                              <span className="min-w-0 flex-1 text-left">
                                <span className="block truncate text-sm font-medium text-gray-900">{o.name}</span>
                                {optDeposit > 0 && (
                                  <span className="block text-xs font-medium text-gray-500">
                                    +{fmt(optDeposit, currency)} {t("cpv_deposit")}
                                  </span>
                                )}
                              </span>
                            );
                            const price = o.price > 0 && (
                              <span className="shrink-0 text-sm tabular-nums text-gray-500">+{fmt(o.price, currency)}</span>
                            );
                            if (single) {
                              return (
                                <button
                                  key={o.sku}
                                  type="button"
                                  role="radio"
                                  aria-checked={qty > 0}
                                  onClick={() => pick(g, o.sku)}
                                  className={rowClass(qty > 0)}
                                >
                                  <RadioDot checked={qty > 0} />
                                  {label}
                                  {price}
                                </button>
                              );
                            }
                            return (
                              <div key={o.sku} className={rowClass(qty > 0)}>
                                {label}
                                {price}
                                <div className="flex shrink-0 items-center gap-1">
                                  {qty > 0 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => dec(o.sku)}
                                        className="flex h-7 w-7 items-center justify-center rounded-full border border-gray-300"
                                      >
                                        <Minus size={14} />
                                      </button>
                                      <span className="w-5 text-center text-sm font-bold text-gray-900">{qty}</span>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => inc(g, o.sku)}
                                    disabled={count >= g.max}
                                    className={`flex h-7 w-7 items-center justify-center rounded-full border disabled:opacity-40 ${
                                      qty > 0 ? "border-[#DC3173] bg-[#DC3173] text-white" : "border-gray-300"
                                    }`}
                                  >
                                    <Plus size={14} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer: the price the customer would pay, then this panel's actions
            where the customer's quantity and "Add to cart" are. */}
        <div className="border-t border-gray-200 bg-white p-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-gray-500">{t("cpv_total")}</p>
              <p className="text-lg font-bold text-gray-900">{fmt(total, currency)}</p>
            </div>
            {actions && <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>}
          </div>
          <p className="mt-2 text-center text-xs text-gray-500">
            {t("cpv_incl_vat")} -&nbsp;{fmt(vatAmount, currency)}
            {deposit > 0 && ` · ${t("cpv_plus_deposit")}\u00A0${fmt(deposit, currency)}`}
          </p>
        </div>
      </div>
    </div>
  );
}

function rowClass(selected: boolean) {
  return `flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors ${
    selected ? "border-[#DC3173] bg-[#DC3173]/5" : "border-gray-200 bg-white hover:bg-gray-50"
  }`;
}

function RadioDot({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        checked ? "border-[#DC3173]" : "border-gray-300"
      }`}
    >
      {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#DC3173]" />}
    </span>
  );
}
