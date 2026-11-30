"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ACTIVITY_ACTIONS, ACTIVITY_ENTITIES, ACTIVITY_GROUPS, ACTIVITY_ROLES, ACTIVITY_TYPES, activityLabel,
} from "@/consts/activity-logs.const";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, RotateCw, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type TransitionStartFunction } from "react";

const ALL = "ALL";
const FILTERS = ["action", "role", "entityType", "type"] as const;

/** Accents and case don't matter when looking for an action. */
const plain = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default function ActivityLogFilters({ transition }: { transition: [boolean, TransitionStartFunction] }) {
  const { t, lang } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = transition;

  const update = (changes: Record<string, string>) => {
    // The address bar, not the render: two quick changes must not undo each other.
    const params = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([key, value]) => (value ? params.set(key, value) : params.delete(key)));
    params.delete("page");
    startTransition(() => router.push(`?${params.toString()}`, { scroll: false }));
  };

  // Search: sent 400 ms after the last key.
  const urlSearch = searchParams.get("searchTerm") ?? "";
  const [search, setSearch] = useState(urlSearch);
  const [lastUrlSearch, setLastUrlSearch] = useState(urlSearch);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (urlSearch !== lastUrlSearch) {
    setLastUrlSearch(urlSearch);
    // Unless the person has typed on since.
    if (search.trim() === lastUrlSearch) setSearch(urlSearch);
  }
  const stopTimer = () => {
    if (timer.current) clearTimeout(timer.current);
  };
  useEffect(() => stopTimer, []);
  const onSearch = (value: string) => {
    setSearch(value);
    stopTimer();
    timer.current = setTimeout(() => update({ searchTerm: value.trim() }), 400);
  };
  const clearSearch = () => {
    stopTimer();
    setSearch("");
    update({ searchTerm: "" });
  };

  const active = FILTERS.some((key) => searchParams.get(key)) || !!urlSearch;
  const clearAll = () => {
    stopTimer();
    setSearch("");
    update({ searchTerm: "", action: "", role: "", entityType: "", type: "" });
  };

  const select = (key: "role" | "entityType" | "type", all: string, dict: Record<string, { en: string; pt: string }>) => {
    const value = searchParams.get(key) ?? "";
    const items = Object.keys(dict);
    if (key === "entityType") {
      items.sort((a, b) => dict[a][lang].localeCompare(dict[b][lang], lang));
    }
    // From a link or bookmark: still shown, so it can be seen and removed.
    if (value && !items.includes(value)) items.push(value);
    return (
      <Select value={value || ALL} onValueChange={(next) => update({ [key]: next === ALL ? "" : next })}>
        <SelectTrigger aria-label={all} className={cn("w-full bg-white", value && "border-[#DC3173] text-[#DC3173]")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="max-h-80">
          <SelectItem value={ALL}>{all}</SelectItem>
          {items.map((item) => (
            <SelectItem key={item} value={item}>{activityLabel(dict, item, lang)}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  };

  const sort = searchParams.get("sortBy") === "createdAt" ? "createdAt" : "-createdAt";

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("alog_search")}
            aria-label={t("alog_search")}
            className="bg-white pl-9 pr-9"
          />
          {search && (
            <button type="button" onClick={clearSearch} aria-label={t("clear")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex gap-3">
          <Select value={sort} onValueChange={(next) => update({ sortBy: next === "createdAt" ? next : "" })}>
            <SelectTrigger aria-label={t("sort_by")} className="flex-1 bg-white sm:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="-createdAt">{t("newest_first")}</SelectItem>
              <SelectItem value="createdAt">{t("oldest_first")}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" disabled={isPending} onClick={() => startTransition(() => router.refresh())} className="gap-2">
            <RotateCw className={cn("h-4 w-4", isPending && "animate-spin text-[#DC3173]")} />
            {t("refresh")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <ActionFilter value={searchParams.get("action") ?? ""} onChange={(action) => update({ action })} />
        {select("role", t("alog_all_roles"), ACTIVITY_ROLES)}
        {select("entityType", t("alog_all_entities"), ACTIVITY_ENTITIES)}
        {select("type", t("alog_all_types"), ACTIVITY_TYPES)}
      </div>

      {active && (
        <Button variant="ghost" size="sm" onClick={clearAll} className="gap-1 text-[#DC3173] hover:bg-pink-50 hover:text-[#DC3173]">
          <X className="h-4 w-4" /> {t("alog_clear")}
        </Button>
      )}
    </div>
  );
}

/** Around a hundred actions: grouped, and found by typing. */
function ActionFilter({ value, onChange }: { value: string; onChange: (action: string) => void }) {
  const { t, lang } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const words = plain(query).split(/\s+/).filter(Boolean);
  const groups = Object.entries(ACTIVITY_GROUPS)
    .map(([key, label]) => ({
      key,
      label: label[lang],
      actions: Object.keys(ACTIVITY_ACTIONS).filter((action) => {
        const item = ACTIVITY_ACTIONS[action];
        if (item.group !== key) return false;
        const haystack = plain(`${item[lang]} ${action} ${action.replace(/_/g, " ")} ${label[lang]}`);
        return words.every((word) => haystack.includes(word));
      }),
    }))
    .filter((group) => group.actions.length > 0);

  const choose = (action: string) => {
    setOpen(false);
    setQuery("");
    if (action !== value) onChange(action);
  };

  const row = (action: string, label: string) => (
    <button
      key={action || ALL}
      type="button"
      aria-pressed={value === action}
      onClick={() => choose(action)}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-pink-50 focus-visible:bg-pink-50 focus-visible:outline-none",
        value === action && "font-medium text-[#DC3173]",
      )}
    >
      {label}
      {value === action && <Check className="h-4 w-4 shrink-0" />}
    </button>
  );

  return (
    <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(""); }}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          aria-label={t("alog_all_actions")}
          className={cn("w-full min-w-0 justify-between bg-white px-3 font-normal", value && "border-[#DC3173] text-[#DC3173] hover:text-[#DC3173]")}
        >
          <span className="truncate">{value ? activityLabel(ACTIVITY_ACTIONS, value, lang) : t("alog_all_actions")}</span>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(24rem,calc(100vw-2rem))] p-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && groups[0] && query && choose(groups[0].actions[0])}
          placeholder={t("alog_search_action")}
          aria-label={t("alog_search_action")}
        />
        <div className="mt-2 max-h-72 overflow-y-auto overscroll-contain">
          {!query && row("", t("alog_all_actions"))}
          {groups.map((group) => (
            <div key={group.key}>
              <p className="px-2 pb-1 pt-3 text-xs font-semibold text-gray-500">{group.label}</p>
              {group.actions.map((action) => row(action, ACTIVITY_ACTIONS[action][lang]))}
            </div>
          ))}
          {groups.length === 0 && <p className="p-4 text-center text-sm text-gray-500">{t("alog_no_action")}</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
