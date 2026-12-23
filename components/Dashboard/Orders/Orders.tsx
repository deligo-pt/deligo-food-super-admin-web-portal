"use client";

import OrderTable from "@/components/Dashboard/Orders/OrderTable";
import ExportPopover from "@/components/ExportPopover/ExportPopover";
import AllFilters from "@/components/Filtering/AllFilters";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { useTranslation } from "@/hooks/use-translation";
import { REFUND_STATUS, REFUND_STATUS_META } from "@/consts/order.const";
import { FilterOption, TMeta } from "@/types";
import { TOrder } from "@/types/order.type";
import { generateOrderCSV } from "@/utils/csv/orderCSV";
import { generateOrderPDF } from "@/utils/pdf/orderPdf";
import { getSortOptions, SortOptionKey } from "@/utils/sortOptions";
import { motion } from "framer-motion";
import { useMemo } from "react";

interface IProps {
  ordersResult: { data: TOrder[]; meta?: TMeta };
  /** Offer the refund status filter */
  showFilters?: boolean;
  title: string;
  subtitle?: string;
}
const sortFields = ["newest", "oldest"] as SortOptionKey[];

const refundFilterValues = [
  REFUND_STATUS.PENDING,
  REFUND_STATUS.FAILED,
  REFUND_STATUS.UNKNOWN,
  REFUND_STATUS.IN_PROGRESS,
  REFUND_STATUS.REFUNDED,
];

export default function Orders({
  ordersResult,
  showFilters = false,
  title,
  subtitle,
}: IProps) {
  const { t, lang } = useTranslation();
  const sortOptions = getSortOptions(t, sortFields);

  // AllFilters re-syncs whenever this list changes, so it must keep its identity
  const filterOptions = useMemo<FilterOption[] | undefined>(
    () =>
      showFilters
        ? [
            {
              label: "refund_status",
              key: "refundStatus",
              placeholder: t("select_refund_status"),
              type: "select",
              items: refundFilterValues.map((value) => ({
                label: t(REFUND_STATUS_META[value].labelKey),
                value,
                clearKeys: ["page"], // a filtered list starts at page 1
              })),
            },
          ]
        : undefined,
    // `t` is a new function on every render; its words only change with `lang`
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showFilters, lang],
  );

  const orders = ordersResult?.data || [];
  const meta = ordersResult?.meta;

  return (
    <div className="space-y-6 max-w-full">
      {/* Page Title */}
      <TitleHeader
        title={t(`${title}`)}
        subtitle={t(`${subtitle}`)}
        extraComponent={
          <>
            <ExportPopover
              onPDFClick={() => generateOrderPDF(orders, meta)}
              onCSVClick={() => generateOrderCSV(orders, meta)}
            />
          </>
        }
      />

      {/* Filters */}
      <AllFilters sortOptions={sortOptions} filterOptions={filterOptions} />

      {/* Order Table */}
      <OrderTable orders={ordersResult?.data || []} meta={ordersResult?.meta as TMeta} />

      {/* Pagination */}
      {!!ordersResult?.meta?.totalPage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 md:px-6"
        >
          <PaginationComponent
            totalPages={ordersResult?.meta?.totalPage as number}
          />
        </motion.div>
      )}
    </div>
  );
}
