"use client";

import ReusableTable, { Column } from "@/components/common/ReusableTable";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import SelectFilter from "@/components/Filtering/SelectFilter";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/hooks/use-translation";
import { TMeta } from "@/types";
import { TPosCharge } from "@/types/vendor-rank.type";
import { motion } from "framer-motion";
import { BadgeX, Eye, Info, MoreVertical, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  canWaive,
  euro,
  formatDateTime,
  formatDay,
  formatMonth,
  outstandingOf,
  STATUS_KEYS,
  STATUS_STYLES,
  vendorOf,
} from "./pos-charge.utils";
import WaivePosChargeDialog from "./WaivePosChargeDialog";

interface IProps {
  charges: TPosCharge[];
  meta?: TMeta;
  loadError?: string;
  isFiltered?: boolean;
}

const header = (label: string) => (
  <div className="text-[#DC3173] flex gap-2 items-center">{label}</div>
);

export default function PosCharges({ charges, meta, loadError, isFiltered }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [waiving, setWaiving] = useState<TPosCharge | null>(null);
  const [viewing, setViewing] = useState<TPosCharge | null>(null);

  const typeLabel = (c: TPosCharge) =>
    c.chargeType === "RENTAL"
      ? t("pos_rental_charge")
      : `${t("pos_installment_charge")} ${c.installmentNumber ?? "?"}/${c.installmentCount ?? "?"}`;

  const periodLabel = (c: TPosCharge) =>
    c.chargeType === "RENTAL"
      ? `${t("pos_week_of")} ${formatDay(c.weekStart)}`
      : formatMonth(c.weekStart);

  const statusBadge = (c: TPosCharge) => (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider whitespace-nowrap ${STATUS_STYLES[c.status]}`}
    >
      {t(STATUS_KEYS[c.status])}
    </span>
  );

  const columns: Column<TPosCharge>[] = [
    {
      header: header(t("vendor")),
      accessor: (c) => {
        const v = vendorOf(c);
        return (
          <div className="min-w-40">
            <p className="font-medium text-gray-900">
              {v.business || v.owner || "—"}
              {v.isBranch && (
                <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                  {t("pos_branch_tag")}
                </span>
              )}
            </p>
            {v.business && v.owner && <p className="text-xs text-gray-500">{v.owner}</p>}
            {v.userId && (
              <button
                type="button"
                onClick={() => router.push("/admin/vendor/" + v.userId)}
                className="font-mono text-xs text-[#DC3173] hover:underline"
              >
                {v.userId}
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: header(t("charge_type")),
      accessor: (c) => (
        <span
          className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ${
            c.chargeType === "RENTAL" ? "bg-[#DC3173]/10 text-[#DC3173]" : "bg-violet-100 text-violet-700"
          }`}
        >
          {typeLabel(c)}
        </span>
      ),
    },
    { header: header(t("week_or_month")), accessor: (c) => <span className="whitespace-nowrap">{periodLabel(c)}</span> },
    {
      header: header(t("total")),
      accessor: (c) => (
        <div className="whitespace-nowrap">
          <p className="font-semibold text-gray-900">{euro(c.totalAmount)}</p>
          <p className="text-xs text-gray-500">
            {euro(c.baseAmount)} + {c.vatRate}% {t("pos_vat")}
          </p>
        </div>
      ),
    },
    {
      header: header(t("collected_amount")),
      accessor: (c) => (
        <div className="whitespace-nowrap">
          <p className="text-gray-900">{euro(c.collectedAmount)}</p>
          {c.status !== "PAID" && c.status !== "WAIVED" && (
            <p className="text-xs text-amber-700">
              {t("pos_outstanding")}: {euro(outstandingOf(c))}
            </p>
          )}
          {!!c.waivedAmount && (
            <p className="text-xs text-gray-500">
              {t("pos_waived_amount")}: {euro(c.waivedAmount)}
            </p>
          )}
        </div>
      ),
    },
    { header: header(t("status")), accessor: statusBadge },
    {
      header: header(t("actions")),
      accessor: (c) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={t("actions")} className="p-1 rounded hover:bg-gray-100">
              <MoreVertical className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setViewing(c)}>
              <Eye className="w-4 h-4" />
              {t("view_details")}
            </DropdownMenuItem>
            {canWaive(c) && (
              <DropdownMenuItem
                className="text-[#DC3173] focus:text-[#DC3173]"
                onClick={() => setWaiving(c)}
              >
                <BadgeX className="w-4 h-4 text-[#DC3173]" />
                {t("waive")}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const tableMeta: TMeta = meta ?? { page: 1, limit: 10, total: charges.length, totalPage: 1 };

  return (
    <div className="space-y-6 max-w-full">
      <TitleHeader title={t("pos_charges")} subtitle={t("pos_charges_subtitle")} />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
      >
        <p className="flex items-start gap-2 text-sm text-gray-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
          {t("pos_billing_note")}
        </p>
        <div className="flex gap-2">
          <div className="w-44">
            <SelectFilter
              paramName="status"
              placeholder={t("all_statuses")}
              defaultValue="All"
              options={[
                { label: t("all_statuses"), value: "All" },
                { label: t("pos_status_due"), value: "DUE" },
                { label: t("pos_status_partial"), value: "PARTIAL" },
                { label: t("pos_status_paid"), value: "PAID" },
                { label: t("pos_status_waived"), value: "WAIVED" },
              ]}
              isAllNeeded={false}
            />
          </div>
          <div className="w-44">
            <SelectFilter
              paramName="chargeType"
              placeholder={t("all_types")}
              defaultValue="All"
              options={[
                { label: t("all_types"), value: "All" },
                { label: t("pos_rental_charge"), value: "RENTAL" },
                { label: t("pos_installment_charge"), value: "INSTALLMENT" },
              ]}
              isAllNeeded={false}
            />
          </div>
        </div>
      </motion.div>

      {loadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</p>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white shadow-md rounded-2xl p-4 md:p-6 mb-5 overflow-x-auto"
      >
        {charges.length === 0 && !loadError ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <div className="rounded-full bg-[#DC3173]/10 p-3">
              <BadgeX className="h-6 w-6 text-[#DC3173]" />
            </div>
            <p className="max-w-md text-sm text-gray-600">
              {isFiltered ? t("no_pos_charges_filtered") : t("no_pos_charges")}
            </p>
            {!isFiltered && (
              <Link
                href="/admin/global-settings?tab=vendor-ranks-pos"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#DC3173] hover:underline"
              >
                <Settings2 className="h-4 w-4" />
                {t("pos_open_settings")}
              </Link>
            )}
          </div>
        ) : (
          <ReusableTable
            data={charges}
            meta={tableMeta}
            columns={columns}
            getRowKey={(c) => c._id}
            emptyMessage={t("no_pos_charges")}
          />
        )}
      </motion.div>

      {!!meta?.totalPage && meta.totalPage > 1 && (
        <div className="px-4 md:px-6">
          <PaginationComponent totalPages={meta.totalPage} />
        </div>
      )}

      <WaivePosChargeDialog
        charge={waiving}
        onOpenChange={(o) => !o && setWaiving(null)}
        periodLabel={periodLabel}
        typeLabel={typeLabel}
      />

      {/* Details: collections and waive record */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
                  {typeLabel(viewing)} · {periodLabel(viewing)}
                  {statusBadge(viewing)}
                </DialogTitle>
                <DialogDescription>
                  {(() => {
                    const v = vendorOf(viewing);
                    return [v.business, v.owner, v.userId].filter(Boolean).join(" · ");
                  })()}
                </DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-2 gap-3 text-sm">
                {[
                  [t("total"), `${euro(viewing.totalAmount)} (${euro(viewing.baseAmount)} + ${euro(viewing.vatAmount)} ${t("pos_vat")})`],
                  [t("collected_amount"), euro(viewing.collectedAmount)],
                  [t("pos_outstanding"), euro(outstandingOf(viewing))],
                  [t("pos_waived_amount"), euro(viewing.waivedAmount)],
                ].map(([k, val]) => (
                  <div key={k} className="rounded-lg bg-gray-50 px-3 py-2">
                    <dt className="text-xs text-gray-500">{k}</dt>
                    <dd className="font-medium text-gray-900">{val}</dd>
                  </div>
                ))}
              </dl>

              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">{t("pos_collections")}</p>
                {viewing.collections?.length ? (
                  <ul className="divide-y rounded-lg border text-sm">
                    {viewing.collections.map((col, i) => (
                      <li key={i} className="flex justify-between gap-3 px-3 py-2">
                        <span className="text-gray-600">{formatDateTime(col.collectedAt)}</span>
                        <span className="font-medium text-gray-900">{euro(col.amount)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">{t("pos_no_collections")}</p>
                )}
              </div>

              {viewing.status === "WAIVED" || viewing.waivedAt ? (
                <div className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm">
                  <p className="text-xs text-gray-500">
                    {t("pos_waived_on")} {formatDateTime(viewing.waivedAt)}
                  </p>
                  <p className="text-gray-800">{viewing.waiveReason || "—"}</p>
                </div>
              ) : null}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
