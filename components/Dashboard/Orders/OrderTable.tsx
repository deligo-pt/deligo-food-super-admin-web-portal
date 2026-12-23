"use client";


import { useTranslation } from "@/hooks/use-translation";
import { TOrder } from "@/types/order.type";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { getOrderColumns } from "./OrderColumns";
import ReusableTable from "@/components/common/ReusableTable";
import { TRefundAction } from "@/utils/orderRefund";
import { useState, useTransition } from "react";
import CancelOrderModal from "./CancelOrderModal";
import RefundModal from "./RefundModal";
import { TMeta } from "@/types";

interface IProps {
  orders: TOrder[];
  meta: TMeta;
}

export default function OrderTable({ orders, meta }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [target, setTarget] = useState<{
    order: TOrder;
    action: TRefundAction;
  } | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TOrder | null>(null);
  const [isRefreshing, startRefresh] = useTransition();

  const columns = getOrderColumns({
    t,
    router,
    onRefundAction: (order, action) => setTarget({ order, action }),
    onCancelOrder: setCancelTarget,
    isRefreshing,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white shadow-md rounded-2xl p-4 md:p-6 mb-2 overflow-x-auto"
    >
      <ReusableTable
        data={orders}
        meta={meta}
        columns={columns}
        getRowKey={(row) => row._id as string}
        emptyMessage={t("no_orders_found")}
      />

      {cancelTarget && (
        <CancelOrderModal
          order={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onSettled={() => startRefresh(() => router.refresh())}
        />
      )}

      {target && (
        <RefundModal
          {...target}
          onClose={() => setTarget(null)}
          onSettled={() => startRefresh(() => router.refresh())}
        />
      )}
    </motion.div>
  );
}