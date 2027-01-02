"use client";

import CreateInvoices from "@/components/Dashboard/Orders/MissingInvoices/CreateInvoices";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useTranslation } from "@/hooks/use-translation";
import {
  TMissingInvoice,
  TMissingInvoices,
} from "@/types/missing-invoice.type";
import { needsManualCheck, syncErrorText } from "@/utils/missingInvoices";
import { format } from "date-fns";
import { CircleCheck, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const formatDate = (date?: string | null) =>
  date ? format(new Date(date), "dd/MM/yyyy, HH:mm") : "-";

export default function MissingInvoices({
  invoices,
}: {
  invoices: TMissingInvoices;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const { total, orders } = invoices;
  // Orders of this visit's runs whose outcome is not known. The backend may
  // not have marked them yet, so they are held back here too.
  const [unsure, setUnsure] = useState<string[]>([]);
  const isManual = (order: TMissingInvoice) =>
    needsManualCheck(order) || unsure.includes(order.orderId);
  const refresh = () => startRefresh(() => router.refresh());

  return (
    <div>
      <TitleHeader
        title={total ? `${t("mi_title")} (${total})` : t("mi_title")}
        subtitle={t("mi_subtitle")}
        buttonInfo={{
          text: t("refresh"),
          icon: RefreshCw,
          disabled: isRefreshing,
          onClick: refresh,
        }}
      />

      <CreateInvoices
        list={orders}
        needsManualCheck={isManual}
        disabled={isRefreshing}
        onFinished={(summary) => {
          setUnsure((current) => [...current, ...summary.unsure]);
          refresh();
        }}
      />

      <div
        aria-busy={isRefreshing}
        className={`rounded-2xl bg-white p-4 shadow-md transition-opacity md:p-6 ${isRefreshing ? "opacity-60" : ""}`}
      >
        {orders.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <CircleCheck className="h-8 w-8 text-green-600" />
            <p className="font-semibold text-gray-900">{t("mi_empty")}</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                {[
                  "order_id",
                  "mi_order_date",
                  "status",
                  "reason",
                  "last_attempt",
                ].map((key) => (
                  <TableHead key={key} className="text-[#DC3173]">
                    {t(key)}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => {
                const href = `/admin/all-orders/${order.orderId}`;
                const manual = isManual(order);

                return (
                  <TableRow
                    key={order._id}
                    className="cursor-pointer"
                    onClick={() => router.push(href)}
                  >
                    <TableCell className="font-medium">
                      <Link
                        href={href}
                        className="hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {order.orderId}
                      </Link>
                    </TableCell>
                    <TableCell>{formatDate(order.createdAt)}</TableCell>
                    <TableCell>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${manual ? "bg-amber-100 text-amber-800" : "bg-red-50 text-red-700"}`}
                      >
                        {t(manual ? "mi_manual_check" : "mi_missing")}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-56 max-w-md whitespace-normal wrap-break-word text-gray-600">
                      {syncErrorText(order.invoiceSync?.syncError) || "-"}
                    </TableCell>
                    <TableCell>
                      {formatDate(order.invoiceSync?.syncedAt)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
