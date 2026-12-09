"use client";

/**
 * Unverified customer cleanup (temporary, admin only): customers who never
 * verified their OTP, most of them bots. Lists them with filters and deletes
 * the selected ones. Remove with the backend's UnverifiedCustomerCleanup module.
 * Postman: Unverified Customer Cleanup (temporary).
 */

import ReusableTable, { Column } from "@/components/common/ReusableTable";
import AllFilters from "@/components/Filtering/AllFilters";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import DeleteModal from "@/components/Modals/DeleteModal";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useTranslation } from "@/hooks/use-translation";
import {
  deleteUnverifiedCustomersReq,
  getAllUnverifiedCustomersReq,
} from "@/services/dashboard/customer/unverified-customer.service";
import { FilterOption, TMeta } from "@/types";
import { TUnverifiedCustomer } from "@/types/unverifiedCustomer.type";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  CalendarDays,
  CircleCheckBig,
  Cog,
  Columns3,
  Fingerprint,
  Gift,
  IdCard,
  Info,
  KeyRound,
  ListChecks,
  Loader2,
  Mail,
  Phone,
  ShoppingBag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

interface IProps {
  result: { data: TUnverifiedCustomer[]; meta?: TMeta; error?: string };
}

// Same look as the other selection boxes in the panel (sheet row 10).
const checkboxClass =
  "h-5 w-5 shrink-0 rounded-md border-2 border-[#DC3173]/50 bg-white shadow-sm transition-colors hover:border-[#DC3173] " +
  "data-[state=checked]:border-[#DC3173] data-[state=checked]:bg-[#DC3173] data-[state=checked]:text-white";

const fullName = (c: TUnverifiedCustomer) => `${c.name?.firstName ?? ""} ${c.name?.lastName ?? ""}`.trim();

/** The API takes at most 200 ids per delete. */
const DELETE_BATCH = 200;

// Column control: every data column can be hidden; the choice is kept in the browser.
type TColumnId =
  | "userId" | "name" | "email" | "phone" | "status" | "emailVerified" | "phoneVerified"
  | "createdAt" | "hasOrders" | "referrals" | "customerId" | "authUserId";
const COLUMN_IDS: TColumnId[] = [
  "userId", "name", "email", "phone", "status", "emailVerified", "phoneVerified",
  "createdAt", "hasOrders", "referrals", "customerId", "authUserId",
];
// Off by default: the same on nearly every row here (all unverified, no name,
// APPROVED) or internal ids. Still available in the Columns menu.
const DEFAULT_HIDDEN: TColumnId[] = ["name", "status", "emailVerified", "phoneVerified", "customerId", "authUserId"];
// Bump the version when DEFAULT_HIDDEN changes, so choices saved under the old
// default are dropped and everyone starts from the new one.
const COLUMNS_STORAGE_KEY = "deligo-admin-unverified-customers-hidden-columns-v2";

/** Filters that change who is listed (not the page): a change clears the selection. */
const FILTER_KEYS = ["searchTerm", "dateFrom", "dateTo", "olderThanHours", "hasReferral"];

type TPicked = { referralCount: number };

export default function UnverifiedCustomers({ result }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const customers = useMemo(() => result?.data ?? [], [result?.data]);
  const total = result?.meta?.total ?? customers.length;

  const filterQuery = useMemo(() => {
    const q: Record<string, string> = {};
    for (const k of FILTER_KEYS) {
      const v = searchParams.get(k);
      if (v) q[k] = v;
    }
    return q;
  }, [searchParams]);
  const filterKey = JSON.stringify(filterQuery);

  // ── Selection: kept across pages, cleared when the filters change ──
  const [selection, setSelection] = useState<{ key: string; ids: Map<string, TPicked>; everything: boolean }>({
    key: filterKey,
    ids: new Map(),
    everything: false,
  });
  const current = selection.key === filterKey ? selection : { key: filterKey, ids: new Map<string, TPicked>(), everything: false };
  const selected = current.ids;
  const update = (fn: (ids: Map<string, TPicked>) => Map<string, TPicked>) =>
    setSelection((prev) => {
      const ids = prev.key === filterKey ? prev.ids : new Map<string, TPicked>();
      return { key: filterKey, ids: fn(new Map(ids)), everything: false };
    });
  const clearSelection = () => setSelection({ key: filterKey, ids: new Map(), everything: false });

  // Customers with orders are never deleted by the server, so they can't be picked.
  const selectable = customers.filter((c) => !c.hasOrders);
  const allOnPage = selectable.length > 0 && selectable.every((c) => selected.has(c._id));
  const someOnPage = selectable.some((c) => selected.has(c._id));

  const toggle = (c: TUnverifiedCustomer, on: boolean) =>
    update((ids) => {
      if (on) ids.set(c._id, { referralCount: c.referralCount });
      else ids.delete(c._id);
      return ids;
    });
  const togglePage = (on: boolean) =>
    update((ids) => {
      for (const c of selectable) {
        if (on) ids.set(c._id, { referralCount: c.referralCount });
        else ids.delete(c._id);
      }
      return ids;
    });

  const [loadingAll, setLoadingAll] = useState(false);
  const selectEverything = async () => {
    setLoadingAll(true);
    const res = await getAllUnverifiedCustomersReq(filterQuery);
    setLoadingAll(false);
    if (!res.success) {
      toast.error(res.message || t("ucc_load_failed"));
      return;
    }
    const ids = new Map<string, TPicked>();
    for (const c of res.data) if (!c.hasOrders) ids.set(c._id, { referralCount: c.referralCount });
    setSelection({ key: filterKey, ids, everything: true });
    const withOrders = res.data.length - ids.size;
    if (withOrders > 0) toast.info(t("ucc_all_left_out").replace("{count}", String(withOrders)));
  };

  // ── Column control ──
  const [hidden, setHidden] = useState<Set<TColumnId>>(new Set(DEFAULT_HIDDEN));
  useEffect(() => {
    try {
      const saved = localStorage.getItem(COLUMNS_STORAGE_KEY);
      if (!saved) return;
      const ids = (JSON.parse(saved) as string[]).filter((id): id is TColumnId => COLUMN_IDS.includes(id as TColumnId));
      // Reading the browser's saved choice once, after mount (not during SSR).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHidden(new Set(ids));
    } catch {
      /* a bad saved value: keep the default */
    }
  }, []);
  const saveHidden = (next: Set<TColumnId>) => {
    setHidden(next);
    try {
      localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify(Array.from(next)));
    } catch {
      /* storage full or blocked: the choice lasts until reload */
    }
  };
  const toggleColumn = (id: TColumnId, show: boolean) => {
    const next = new Set(hidden);
    if (show) next.delete(id);
    else next.add(id);
    saveHidden(next);
  };

  // ── Date range: typed here, written to the URL on Apply ──
  const [dateFrom, setDateFrom] = useState(searchParams.get("dateFrom") ?? "");
  const [dateTo, setDateTo] = useState(searchParams.get("dateTo") ?? "");
  const pushDates = (from: string, to: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (from) params.set("dateFrom", from);
    else params.delete("dateFrom");
    if (to) params.set("dateTo", to);
    else params.delete("dateTo");
    params.delete("page");
    router.push(`?${params.toString()}`);
  };
  const hasDates = !!(searchParams.get("dateFrom") || searchParams.get("dateTo"));

  const filterOptions: FilterOption[] = [
    {
      label: t("ucc_filter_age"),
      key: "olderThanHours",
      placeholder: t("ucc_filter_age"),
      type: "select",
      items: [
        { label: t("all"), value: "all", clear: true },
        { label: t("ucc_older_24h"), value: "24" },
        { label: t("ucc_older_3d"), value: "72" },
        { label: t("ucc_older_7d"), value: "168" },
      ],
    },
    {
      label: t("ucc_filter_referral"),
      key: "hasReferral",
      placeholder: t("ucc_filter_referral"),
      type: "select",
      items: [
        { label: t("all"), value: "all", clear: true },
        { label: t("ucc_with_referral"), value: "true" },
        { label: t("ucc_without_referral"), value: "false" },
      ],
    },
  ];

  // ── Delete ──
  // `toDelete` holds the ids being confirmed; the referral counts come from the
  // selection (or the row, for the trash icon).
  const [toDelete, setToDelete] = useState<{ ids: string[]; withReferral: number }>({ ids: [], withReferral: 0 });
  const [isDeleting, setIsDeleting] = useState(false);
  const askDeleteSelected = () =>
    setToDelete({
      ids: Array.from(selected.keys()),
      withReferral: Array.from(selected.values()).filter((p) => p.referralCount > 0).length,
    });
  const askDeleteOne = (c: TUnverifiedCustomer) => setToDelete({ ids: [c._id], withReferral: c.referralCount > 0 ? 1 : 0 });

  const reasonText = (reason: string) => {
    const key = `ucc_reason_${reason}`;
    const text = t(key);
    return text === key ? reason.toLowerCase().replace(/_/g, " ") : text;
  };

  const confirmDelete = async () => {
    const ids = toDelete.ids;
    if (!ids.length) return;
    setIsDeleting(true);
    const toastId = toast.loading(t("ucc_deleting"));

    let deleted = 0;
    let failedBatches = 0;
    const skipped: { customerId: string; reason: string }[] = [];
    for (let i = 0; i < ids.length; i += DELETE_BATCH) {
      const batch = ids.slice(i, i + DELETE_BATCH);
      if (ids.length > DELETE_BATCH) {
        toast.loading(
          t("ucc_deleting_progress").replace("{done}", String(i)).replace("{total}", String(ids.length)),
          { id: toastId },
        );
      }
      const res = await deleteUnverifiedCustomersReq(batch);
      if (res?.success && res.data && "deletedCount" in res.data) {
        deleted += res.data.deletedCount;
        skipped.push(...(res.data.skippedIds ?? []));
      } else {
        failedBatches += 1;
      }
    }
    setIsDeleting(false);

    if (deleted === 0 && failedBatches > 0) {
      toast.error(t("ucc_delete_failed"), { id: toastId });
    } else {
      toast.success(t("ucc_deleted_count").replace("{count}", String(deleted)), { id: toastId });
      if (failedBatches > 0) toast.error(t("ucc_some_batches_failed").replace("{count}", String(failedBatches)));
    }
    if (skipped.length) {
      const reasons = Array.from(new Set(skipped.map((s) => reasonText(s.reason))));
      toast.warning(
        t("ucc_skipped_count").replace("{count}", String(skipped.length)).replace("{reasons}", reasons.join(", ")),
        { duration: 8000 },
      );
    }
    setToDelete({ ids: [], withReferral: 0 });
    clearSelection();
    router.refresh();
  };

  // ── Columns ──
  const head = (icon: ReactNode, label: string) => (
    <div className="flex items-center gap-2 whitespace-nowrap text-[#DC3173]">
      {icon}
      <span>{label}</span>
    </div>
  );
  const yesNo = (ok: boolean | undefined, yes: string, no: string) => (
    <span
      className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        ok ? "border-green-200 bg-green-50 text-green-700" : "border-gray-200 bg-gray-50 text-gray-500"
      }`}
    >
      {ok ? `✔ ${yes}` : `✖ ${no}`}
    </span>
  );
  const mono = (v?: string) => <span className="font-mono text-xs text-gray-500">{v || "—"}</span>;

  const dataColumns: { id: TColumnId; label: string; column: Column<TUnverifiedCustomer> }[] = [
    {
      id: "userId",
      label: t("user_id"),
      column: { header: head(<IdCard className="w-4 h-4" />, t("user_id")), accessor: (c) => <span className="whitespace-nowrap font-medium text-gray-900">{c.userId}</span> },
    },
    {
      id: "name",
      label: t("name"),
      column: {
        header: head(<User className="w-4 h-4" />, t("name")),
        accessor: (c) => (fullName(c) ? <span className="text-gray-900">{fullName(c)}</span> : <span className="text-gray-400">{t("ucc_no_name")}</span>),
      },
    },
    {
      id: "email",
      label: t("email"),
      column: { header: head(<Mail className="w-4 h-4" />, t("email")), accessor: (c) => <span className="text-gray-600">{c.email || "—"}</span> },
    },
    {
      id: "phone",
      label: t("phone"),
      column: { header: head(<Phone className="w-4 h-4" />, t("phone")), accessor: (c) => <span className="whitespace-nowrap text-gray-600">{c.contactNumber || "—"}</span> },
    },
    {
      id: "status",
      label: t("status"),
      column: { header: head(<CircleCheckBig className="w-4 h-4" />, t("status")), accessor: (c) => <span className="text-sm text-gray-600">{c.status || "—"}</span> },
    },
    {
      id: "emailVerified",
      label: t("ucc_email_verified"),
      column: {
        header: head(<BadgeCheck className="w-4 h-4" />, t("ucc_email_verified")),
        accessor: (c) => yesNo(c.isEmailVerified, t("ucc_verified"), t("ucc_not_verified")),
      },
    },
    {
      id: "phoneVerified",
      label: t("ucc_phone_verified"),
      column: {
        header: head(<BadgeCheck className="w-4 h-4" />, t("ucc_phone_verified")),
        accessor: (c) => yesNo(c.isContactNumberVerified, t("ucc_verified"), t("ucc_not_verified")),
      },
    },
    {
      id: "createdAt",
      label: t("ucc_signed_up"),
      column: {
        header: head(<CalendarDays className="w-4 h-4" />, t("ucc_signed_up")),
        accessor: (c) => <span className="whitespace-nowrap text-gray-600">{c.createdAt ? format(new Date(c.createdAt), "dd/MM/yyyy HH:mm") : "—"}</span>,
      },
    },
    {
      id: "hasOrders",
      label: t("ucc_has_orders"),
      column: {
        header: head(<ShoppingBag className="w-4 h-4" />, t("ucc_has_orders")),
        accessor: (c) =>
          c.hasOrders ? (
            <span className="whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">{t("yes")}</span>
          ) : (
            <span className="text-gray-500">{t("no")}</span>
          ),
      },
    },
    {
      id: "referrals",
      label: t("ucc_referrals_col"),
      column: {
        header: head(<Gift className="w-4 h-4" />, t("ucc_referrals_col")),
        accessor: (c) =>
          c.referralCount > 0 ? (
            <span className="rounded-full border border-[#DC3173]/20 bg-[#DC3173]/10 px-2.5 py-0.5 text-xs font-medium text-[#DC3173]">{c.referralCount}</span>
          ) : (
            <span className="text-gray-400">0</span>
          ),
      },
    },
    {
      id: "customerId",
      label: t("ucc_customer_id"),
      column: { header: head(<Fingerprint className="w-4 h-4" />, t("ucc_customer_id")), accessor: (c) => mono(c._id) },
    },
    {
      id: "authUserId",
      label: t("ucc_auth_user_id"),
      column: { header: head(<KeyRound className="w-4 h-4" />, t("ucc_auth_user_id")), accessor: (c) => mono(c.authUserId) },
    },
  ];

  const columns: Column<TUnverifiedCustomer>[] = [
    {
      header: (
        <Checkbox
          aria-label={t("ucc_select_page")}
          title={t("ucc_select_page")}
          className={checkboxClass}
          checked={allOnPage ? true : someOnPage ? "indeterminate" : false}
          disabled={!selectable.length}
          onCheckedChange={(v) => togglePage(v === true)}
        />
      ),
      className: "w-10",
      accessor: (c) => (
        <Checkbox
          aria-label={`${t("select")} ${c.userId}`}
          className={checkboxClass}
          checked={selected.has(c._id)}
          disabled={c.hasOrders}
          title={c.hasOrders ? t("ucc_has_orders_hint") : undefined}
          onCheckedChange={(v) => toggle(c, v === true)}
        />
      ),
    },
    ...dataColumns.filter((d) => !hidden.has(d.id)).map((d) => d.column),
    {
      header: (
        <div className="flex items-center justify-end gap-2 text-[#DC3173] pr-4">
          <Cog className="w-4 h-4" />
          <span>{t("actions")}</span>
        </div>
      ),
      className: "text-right pr-4",
      accessor: (c) => (
        <button
          type="button"
          disabled={c.hasOrders}
          title={c.hasOrders ? t("ucc_has_orders_hint") : t("delete")}
          aria-label={`${t("delete")} ${c.userId}`}
          onClick={() => askDeleteOne(c)}
          className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  const shownCount = COLUMN_IDS.length - hidden.size;

  return (
    <div className="space-y-6 max-w-full">
      <TitleHeader title={t("unverified_customers")} subtitle={t("ucc_subtitle")} />

      <AllFilters filterOptions={filterOptions} searchPlaceholder={t("ucc_search_placeholder")} refreshButton />

      {/* Sign-up date range + what this page is for */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-md md:px-6"
      >
        <label className="flex flex-col gap-1 text-sm text-gray-600">
          {t("ucc_signed_up_from")}
          <Input type="date" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} className="w-44" />
        </label>
        <label className="flex flex-col gap-1 text-sm text-gray-600">
          {t("ucc_signed_up_to")}
          <Input type="date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className="w-44" />
        </label>
        <Button type="button" onClick={() => pushDates(dateFrom, dateTo)} className="bg-[#DC3173] hover:bg-[#DC3173]/90">
          {t("apply")}
        </Button>
        {hasDates && (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDateFrom("");
              setDateTo("");
              pushDates("", "");
            }}
          >
            <X className="h-4 w-4" /> {t("clear")}
          </Button>
        )}
        <p className="ml-auto flex max-w-md items-start gap-2 text-xs text-gray-500">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#DC3173]" />
          {t("ucc_info")}
        </p>
      </motion.div>

      {/* Selection bar */}
      {selected.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#DC3173]/20 bg-[#DC3173]/5 px-4 py-3 md:px-6"
        >
          <span className="rounded-full bg-white px-3 py-1 text-sm font-medium text-[#DC3173] shadow-sm">
            {(current.everything ? t("ucc_selected_all_pages") : t("ucc_selected_count")).replace("{count}", String(selected.size))}
          </span>
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="outline" onClick={clearSelection}>
              {t("clear")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={askDeleteSelected}
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Trash2 className="h-4 w-4" /> {t("delete_selected")}
            </Button>
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="bg-white shadow-md rounded-2xl p-4 md:p-6 mb-2"
      >
        {/* Table toolbar: count, select everything, columns */}
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-gray-500">{t("ucc_total").replace("{count}", String(total))}</p>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={loadingAll || total === 0 || (current.everything && selected.size > 0)}
              onClick={selectEverything}
              className="border-[#DC3173]/30 text-[#DC3173] hover:bg-[#DC3173]/5 hover:text-[#DC3173]"
            >
              {loadingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <ListChecks className="h-4 w-4" />}
              {t("ucc_select_everything").replace("{count}", String(total))}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button type="button" variant="outline">
                  <Columns3 className="h-4 w-4" />
                  {t("ucc_columns")} ({shownCount}/{COLUMN_IDS.length})
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>{t("ucc_show_columns")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {dataColumns.map((d) => (
                  <DropdownMenuCheckboxItem
                    key={d.id}
                    checked={!hidden.has(d.id)}
                    onCheckedChange={(v) => toggleColumn(d.id, v === true)}
                    onSelect={(e) => e.preventDefault()}
                  >
                    {d.label}
                  </DropdownMenuCheckboxItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(e) => {
                    e.preventDefault();
                    saveHidden(new Set());
                  }}
                >
                  {t("ucc_show_all_columns")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={(e) => {
                    e.preventDefault();
                    saveHidden(new Set(DEFAULT_HIDDEN));
                  }}
                >
                  {t("ucc_reset_columns")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="overflow-x-auto">
          <ReusableTable
            data={customers}
            meta={result?.meta as TMeta}
            columns={columns}
            getRowKey={(row) => row._id}
            emptyMessage={result?.error ? t("ucc_load_failed") : t("ucc_none")}
          />
        </div>
      </motion.div>

      {!!result?.meta?.totalPage && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="px-4 md:px-6">
          <PaginationComponent totalPages={result.meta.totalPage} />
        </motion.div>
      )}

      <DeleteModal
        open={toDelete.ids.length > 0}
        onOpenChange={(open) => !open && !isDeleting && setToDelete({ ids: [], withReferral: 0 })}
        onConfirm={confirmDelete}
        isDeleting={isDeleting}
        title={
          toDelete.ids.length === 1
            ? t("ucc_delete_title_one")
            : t("ucc_delete_title").replace("{count}", String(toDelete.ids.length))
        }
        description={[
          t("ucc_delete_desc"),
          toDelete.withReferral ? t("ucc_delete_referral_warning").replace("{count}", String(toDelete.withReferral)) : "",
        ]
          .filter(Boolean)
          .join(" ")}
        confirmText={t("delete")}
      />
    </div>
  );
}
