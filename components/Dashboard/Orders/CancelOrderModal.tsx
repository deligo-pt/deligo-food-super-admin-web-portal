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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";
import { adminCancelOrderReq } from "@/services/dashboard/order/order.service";
import { TOrder } from "@/types/order.type";
import { CANCEL_REASON_MAX, CANCEL_REASON_MIN } from "@/utils/orderCancel";
import { AlertTriangleIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface IProps {
  order: TOrder;
  onClose: () => void;
  /** Runs after every answer, good or bad: the order must be read again */
  onSettled: () => void;
}

/** Cancels an order that waits for a rider. The refund is a separate step. */
export default function CancelOrderModal({ order, onClose, onSettled }: IProps) {
  const { t } = useTranslation();
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const busy = useRef(false);

  const length = reason.trim().length;
  const isValid = length >= CANCEL_REASON_MIN && length <= CANCEL_REASON_MAX;

  const handleConfirm = async () => {
    if (!isValid || busy.current) return;
    busy.current = true;
    setIsSubmitting(true);

    // Other errors keep the dialog open, so the typed reason isn't lost
    let close = false;
    try {
      const res = await adminCancelOrderReq(order.orderId, {
        reason: reason.trim(),
      });

      if (res.success) {
        toast.success(t("cancel_order_done"), { duration: 10000 });
        close = true;
      } else if (res.errorKey === "ORDER_NOT_WAITING_FOR_PARTNER") {
        toast.error(t("cancel_order_err_not_waiting"), { duration: 10000 });
        close = true;
      } else {
        toast.error(
          res.statusCode
            ? res.message || t("something_went_wrong")
            : t("cancel_order_err_no_answer"),
          { duration: 10000 },
        );
      }
    } catch {
      toast.error(t("cancel_order_err_no_answer"), { duration: 10000 });
    } finally {
      busy.current = false;
      setIsSubmitting(false);
      onSettled();
      if (close) onClose();
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !isSubmitting && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {t("cancel_order")} #{order.orderId}
          </DialogTitle>
          <DialogDescription>{t("cancel_order_confirm")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="cancel-order-reason">
            {t("reason")} <span className="text-red-600">*</span>
          </Label>
          <Textarea
            id="cancel-order-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            disabled={isSubmitting}
            aria-describedby="cancel-order-hint"
            className="max-h-60"
          />
          <div
            id="cancel-order-hint"
            className="flex justify-between gap-3 text-xs text-muted-foreground"
          >
            <span>{t("cancel_order_reason_length")}</span>
            <span className={cn(length > CANCEL_REASON_MAX && "text-red-600")}>
              {length}/{CANCEL_REASON_MAX}
            </span>
          </div>
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {t("cancel_order_reason_warning")}
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            {t("close")}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={isSubmitting || !isValid}
            className="bg-[#DC3173] text-white hover:bg-[#DC3173]/90"
          >
            {isSubmitting ? t("processing") : t("cancel_order")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
