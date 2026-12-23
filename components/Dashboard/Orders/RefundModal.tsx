"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { REFUND_STATUS } from "@/consts/order.const";
import { useTranslation } from "@/hooks/use-translation";
import {
  reconcileRefundReq,
  refundOrderReq,
} from "@/services/dashboard/order/order.service";
import { TOrder } from "@/types/order.type";
import { formatPrice } from "@/utils/formatPrice";
import {
  REFUND_ACTION_LABEL,
  refundErrorText,
  TRefundAction,
} from "@/utils/orderRefund";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface IProps {
  order: TOrder;
  action: TRefundAction;
  onClose: () => void;
  /** Runs after every answer, good or bad: the order must be read again */
  onSettled: () => void;
}

/** Confirms and sends one refund, retry or reconcile. */
export default function RefundModal({ order, action, onClose, onSettled }: IProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  // State is too late for a fast double click; this isn't
  const sent = useRef(false);

  const isReconcile = action === "reconcile";

  const showResult = (res: Awaited<ReturnType<typeof reconcileRefundReq>>) => {
    if (!res.success) {
      toast.error(refundErrorText(res, t), { duration: 10000 });
      return;
    }
    if (!isReconcile) {
      toast.success(t("refund_done"));
      return;
    }
    const status = res.data?.refundStatus;
    if (status === REFUND_STATUS.REFUNDED)
      toast.success(t("reconcile_refunded"));
    else if (status === REFUND_STATUS.FAILED)
      toast.warning(t("reconcile_failed"), { duration: 10000 });
    else toast.info(res.message);
  };

  const handleConfirm = async () => {
    if (sent.current) return;
    sent.current = true;
    setIsSubmitting(true);

    try {
      showResult(
        isReconcile
          ? await reconcileRefundReq(order.orderId)
          : await refundOrderReq(order.orderId),
      );
    } catch {
      // The panel's own server didn't answer; the refund may have been sent
      toast.error(t("refund_err_no_answer"), { duration: 10000 });
    } finally {
      onSettled();
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t(REFUND_ACTION_LABEL[action])} #{order.orderId}
          </DialogTitle>
          <DialogDescription>
            {t(isReconcile ? "reconcile_confirm" : "refund_confirm")}
          </DialogDescription>
        </DialogHeader>

        {!isReconcile && (
          <div className="flex justify-between rounded-lg border bg-gray-50 px-4 py-3 text-sm">
            <span className="text-gray-500">{t("total_amount")}</span>
            <span className="font-semibold">
              €{formatPrice(order.payoutSummary?.grandTotal || 0)}
            </span>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            {t("cancel")}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="bg-[#DC3173] text-white hover:bg-[#DC3173]/90"
          >
            {isSubmitting ? t("processing") : t(REFUND_ACTION_LABEL[action])}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
