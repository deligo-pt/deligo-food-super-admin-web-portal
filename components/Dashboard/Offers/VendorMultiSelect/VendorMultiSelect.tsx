"use client";

import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDebounce } from "@/hooks/use-debounce";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { searchApprovedVendorsReq } from "@/services/dashboard/vendor/vendor.service";
import { TOfferVendorOption } from "@/types/offer.type";
import { CheckIcon, ChevronDownIcon, Loader2, Search, XIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface IProps {
    /** Chosen vendors; [] means all vendors. */
    value: TOfferVendorOption[];
    onChange: (vendors: TOfferVendorOption[]) => void;
    invalid?: boolean;
    /** Set inside a dialog, or its scroll lock stops the list from scrolling. */
    inDialog?: boolean;
}

type TList = {
    query: string;
    items: TOfferVendorOption[];
    page: number;
    hasMore: boolean;
    failed: boolean;
};

/**
 * Vendors and branches a platform-wide free delivery offer is limited to
 * (`applicableVendors`). Only approved ones are listed: the server refuses the rest.
 */
export default function VendorMultiSelect({ value, onChange, invalid, inDialog }: IProps) {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const query = useDebounce(search.trim(), 300);
    const [list, setList] = useState<TList | null>(null);
    const [loadingMore, setLoadingMore] = useState(false);
    const loadingMoreRef = useRef(false);

    const loadedQuery = list?.query;
    const loading = loadedQuery !== query;

    // Loads when the list is first opened, then on every new search.
    useEffect(() => {
        if (!open || loadedQuery === query) return;
        let stale = false;
        searchApprovedVendorsReq(query, 1)
            .catch(() => null)
            .then((res) => {
                if (stale) return;
                setList({
                    query,
                    items: res?.data ?? [],
                    page: 1,
                    hasMore: res?.hasMore ?? false,
                    failed: !res?.success,
                });
            });
        return () => {
            stale = true;
        };
    }, [open, query, loadedQuery]);

    const loadMore = async () => {
        if (!list?.hasMore || loading || loadingMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
        const page = list.page + 1;
        const res = await searchApprovedVendorsReq(list.query, page).catch(() => null);
        setList((prev) => {
            // A new search started meanwhile, or the page failed: keep what is shown.
            if (!prev || prev.query !== list.query || !res?.success) return prev;
            const known = new Set(prev.items.map((v) => v._id));
            return {
                ...prev,
                items: [...prev.items, ...res.data.filter((v) => !known.has(v._id))],
                page,
                hasMore: res.hasMore,
            };
        });
        loadingMoreRef.current = false;
        setLoadingMore(false);
    };

    const chosen = new Set(value.map((v) => v._id));
    const remove = (id: string) => onChange(value.filter((v) => v._id !== id));
    const toggle = (vendor: TOfferVendorOption) =>
        chosen.has(vendor._id) ? remove(vendor._id) : onChange([...value, vendor]);

    return (
        <div className="space-y-3">
            <Popover open={open} onOpenChange={setOpen} modal={inDialog}>
                <PopoverTrigger asChild>
                    <button
                        type="button"
                        aria-label={t("vendors")}
                        className={cn(
                            "flex h-12 w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 text-left text-sm shadow-xs outline-none transition-colors focus-visible:border-[#DC3173] focus-visible:ring-[3px] focus-visible:ring-[#DC3173]/20",
                            invalid ? "border-destructive" : "border-input",
                        )}
                    >
                        <span className="truncate">
                            {value.length === 0
                                ? t("all_vendors")
                                : `${t("offer_vendors_chosen")}: ${value.length}`}
                        </span>
                        <ChevronDownIcon className="size-4 shrink-0 text-gray-400" />
                    </button>
                </PopoverTrigger>
                <PopoverContent
                    align="start"
                    className="w-(--radix-popover-trigger-width) p-0"
                >
                    <div className="relative border-b p-2">
                        <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            // Enter would submit the offer form
                            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                            placeholder={t("offer_vendors_search")}
                            aria-label={t("offer_vendors_search")}
                            className="h-10 pl-8"
                        />
                    </div>
                    <div
                        role="listbox"
                        aria-multiselectable
                        aria-label={t("vendors")}
                        aria-busy={loading}
                        className="max-h-64 overflow-y-auto overscroll-contain p-1"
                        onScroll={(e) => {
                            const el = e.currentTarget;
                            if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) void loadMore();
                        }}
                    >
                        {loading ? (
                            <p className="flex items-center justify-center gap-2 py-6 text-sm text-gray-500">
                                <Loader2 className="size-4 animate-spin" />
                                {t("loading")}
                            </p>
                        ) : list?.failed ? (
                            <div className="py-6 text-center text-sm text-gray-500">
                                <p>{t("offer_vendors_load_failed")}</p>
                                <button
                                    type="button"
                                    onClick={() => setList(null)}
                                    className="mt-2 font-medium text-[#DC3173] hover:underline"
                                >
                                    {t("retry")}
                                </button>
                            </div>
                        ) : !list?.items.length ? (
                            <p className="py-6 text-center text-sm text-gray-500">
                                {t("no_vendors_found")}
                            </p>
                        ) : (
                            list.items.map((vendor) => {
                                const isChosen = chosen.has(vendor._id);
                                return (
                                    <button
                                        key={vendor._id}
                                        type="button"
                                        role="option"
                                        aria-selected={isChosen}
                                        onClick={() => toggle(vendor)}
                                        className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-gray-50 focus-visible:bg-gray-100"
                                    >
                                        <span
                                            className={cn(
                                                "flex size-4 shrink-0 items-center justify-center rounded border",
                                                isChosen
                                                    ? "border-[#DC3173] bg-[#DC3173] text-white"
                                                    : "border-gray-300",
                                            )}
                                        >
                                            {isChosen && <CheckIcon className="size-3" />}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate font-medium text-gray-800">
                                                {vendor.name}
                                            </span>
                                            <span className="block truncate text-xs text-gray-500">
                                                {[vendor.userId, vendor.city].filter(Boolean).join(" · ")}
                                            </span>
                                        </span>
                                        {vendor.isBranch && (
                                            <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                                                {t("offer_vendor_branch")}
                                            </span>
                                        )}
                                    </button>
                                );
                            })
                        )}
                        {loadingMore && !loading && (
                            <Loader2 className="mx-auto my-2 size-4 animate-spin text-gray-400" />
                        )}
                    </div>
                </PopoverContent>
            </Popover>

            {value.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    {value.map((vendor) => (
                        <span
                            key={vendor._id}
                            className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#DC3173]/10 py-1 pl-3 pr-1 text-sm text-[#DC3173]"
                        >
                            <span className="truncate">{vendor.name}</span>
                            <button
                                type="button"
                                onClick={() => remove(vendor._id)}
                                aria-label={`${t("remove")} ${vendor.name}`}
                                className="rounded-full p-1 hover:bg-[#DC3173]/15"
                            >
                                <XIcon className="size-3.5" />
                            </button>
                        </span>
                    ))}
                    <button
                        type="button"
                        onClick={() => onChange([])}
                        className="px-1 text-sm font-medium text-gray-500 hover:text-gray-800 hover:underline"
                    >
                        {t("clear")}
                    </button>
                </div>
            )}
        </div>
    );
}
