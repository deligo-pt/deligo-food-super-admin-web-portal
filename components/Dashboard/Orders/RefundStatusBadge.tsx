"use client";

import { Badge } from "@/components/ui/badge";
import { REFUND_STATUS_META } from "@/consts/order.const";
import { useTranslation } from "@/hooks/use-translation";
import { cn } from "@/lib/utils";

/** The refund state in words and colour. A state we don't know is shown as sent. */
export default function RefundStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const { t } = useTranslation();
  if (!status) return <span className="font-medium">N/A</span>;

  const meta = REFUND_STATUS_META[status];

  return (
    <Badge
      variant="outline"
      className={cn(meta?.className ?? "border-gray-200 bg-gray-50 text-gray-600", className)}
    >
      {meta ? t(meta.labelKey) : status.replaceAll("_", " ")}
    </Badge>
  );
}
