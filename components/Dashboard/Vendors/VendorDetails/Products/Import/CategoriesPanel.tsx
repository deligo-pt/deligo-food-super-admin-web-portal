"use client";

/**
 * Import v3 (import-categories-plan.md C3): the file's Categories sheet in the
 * editor. Each category: its name (editable — the products that use it
 * follow), Food / Drinks, whether Import will create it or it already
 * exists, and a remove button. Problems show on the row and block Import.
 */

import { cn } from "@/lib/utils";
import { countText, fillVars } from "@/utils/bulkErrors";
import {
  categoryState,
  type TCategoryType,
  type TFileCategory,
  type TKnownCategory,
} from "@/utils/importCategories";
import { AlertCircle, ChevronDown, ChevronRight, Info, Plus, Tags, X } from "lucide-react";
import { useState } from "react";

type TT = (key: string) => string;

interface IProps {
  t: TT;
  categories: TFileCategory[];
  known: TKnownCategory[];
  errors: Map<string, string>;
  /** Show every problem (after Import was pressed), not only edited rows. */
  showAll: boolean;
  disabled: boolean;
  onRename: (key: string, name: string) => void;
  onType: (key: string, type: TCategoryType) => void;
  onRemove: (key: string) => void;
  onAdd: () => void;
}

export default function CategoriesPanel({ t, categories, known, errors, showAll, disabled, onRename, onType, onRemove, onAdd }: IProps) {
  const [open, setOpen] = useState(true);
  const [touched, setTouched] = useState<Set<string>>(() => new Set());
  const states = categories.map((c) => categoryState(c, known));
  const newCount = states.filter((s, i) => s.kind === "new" && categories[i].name.trim()).length;
  const shownErrors = categories.filter((c) => errors.has(c.key) && (showAll || touched.has(c.key) || c.row > 0)).length;
  const touch = (key: string) => setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  const typeName = (type: TCategoryType) => t(type === "FOOD" ? "import_cat_food" : "import_cat_drinks");

  return (
    <div
      id="sheet-categories"
      className={cn("mb-4 scroll-mt-24 overflow-hidden rounded-lg border", shownErrors ? "border-red-200" : "border-gray-200")}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 bg-gray-50 px-3 py-2.5 text-left"
      >
        {open ? <ChevronDown className="h-4 w-4 text-gray-500" aria-hidden /> : <ChevronRight className="h-4 w-4 text-gray-500" aria-hidden />}
        <Tags className="h-4 w-4 text-[#DC3173]" aria-hidden />
        <span className="text-sm font-semibold text-gray-800">
          {t("import_cats_title")} ({categories.length})
        </span>
        <span className="text-xs text-gray-500">
          {newCount ? countText(t, "import_cats_new_hint", newCount) : t("import_cats_none_new")}
        </span>
        {shownErrors > 0 && (
          <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-red-600">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden />
            {shownErrors}
          </span>
        )}
      </button>

      {open && (
        <ul className="divide-y divide-gray-100">
          {categories.map((c, i) => {
            const state = states[i];
            const error = errors.get(c.key);
            const showError = !!error && (showAll || touched.has(c.key) || c.row > 0);
            const isNew = state.kind === "new";
            // An existing category keeps its own type (D2): its switch shows that one, locked.
            const shownType: TCategoryType | "" = state.kind === "exists" && state.known ? (state.known.classification ?? "") : c.type;
            const note =
              state.kind === "exists" && state.known
                ? state.inactive
                  ? t("import_cat_note_inactive")
                  : state.typeDiffers
                    ? state.known.classification
                      ? fillVars(t("import_cat_note_type_kept"), { type: typeName(state.known.classification) })
                      : t("import_cat_note_no_type")
                    : ""
                : "";
            return (
              <li key={c.key} data-cat={c.key} className="px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <input
                    value={c.name}
                    disabled={disabled}
                    onChange={(e) => {
                      touch(c.key);
                      onRename(c.key, e.target.value);
                    }}
                    placeholder={t("import_cat_name_ph")}
                    aria-label={t("import_cat_name_ph")}
                    aria-invalid={showError}
                    className={cn(
                      "h-9 w-full min-w-0 flex-1 rounded-md border bg-white px-2 text-sm outline-none transition-colors focus:border-[#DC3173] sm:max-w-sm",
                      showError ? "border-red-400" : "border-gray-200",
                    )}
                  />
                  <div
                    role="radiogroup"
                    aria-label={`${t("import_cat_food")} / ${t("import_cat_drinks")}`}
                    className={cn("flex shrink-0 overflow-hidden rounded-md border text-sm", showError && isNew && !c.type ? "border-red-400" : "border-gray-200")}
                  >
                    {(["FOOD", "DRINKS"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={shownType === type}
                        disabled={disabled || !isNew}
                        onClick={() => {
                          touch(c.key);
                          onType(c.key, type);
                        }}
                        className={cn(
                          "px-3 py-1.5 transition-colors disabled:cursor-not-allowed",
                          shownType === type ? "bg-[#DC3173] font-medium text-white" : "bg-white text-gray-600 hover:bg-gray-50",
                          !isNew && shownType !== type && "opacity-50",
                        )}
                      >
                        {typeName(type)}
                      </button>
                    ))}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
                      isNew ? "bg-[#DC3173]/10 text-[#DC3173]" : c.created ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600",
                    )}
                  >
                    {isNew ? t("import_cat_new") : c.created && !state.known ? t("import_cat_created") : t("import_cat_exists")}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(c.key)}
                    disabled={disabled}
                    aria-label={t("import_cat_remove")}
                    title={t("import_cat_remove")}
                    className="ml-auto shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {showError && error && <p className="mt-1 text-xs font-medium text-red-600">{t(error)}</p>}
                {note && (
                  <p className={cn("mt-1 flex items-start gap-1.5 text-xs", state.kind === "exists" && state.inactive ? "text-amber-700" : "text-gray-500")}>
                    <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                    {note}
                  </p>
                )}
              </li>
            );
          })}
          <li className="px-3 py-2">
            <button
              type="button"
              onClick={onAdd}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#DC3173] hover:underline disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden />
              {t("import_cat_add")}
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}
