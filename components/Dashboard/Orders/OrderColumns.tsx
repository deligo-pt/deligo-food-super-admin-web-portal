
import { Column } from "@/components/common/ReusableTable";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TOrder } from "@/types/order.type";
import { formatPrice } from "@/utils/formatPrice";
import { format } from "date-fns";
import {
    CalendarIcon,
    CheckCheckIcon,
    CheckCircleIcon,
    CheckLine,
    Cog,
    EuroIcon,
    HashIcon,
    MoreVertical,
    PackageIcon,
    StarIcon,
    UserIcon,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { canAdminCancel } from "@/utils/orderCancel";
import { getRefundAction, REFUND_ACTION_LABEL, TRefundAction } from "@/utils/orderRefund";

type TFunction = (key: string) => string;

interface GetOrderColumnsParams {
    t: TFunction;
    router: AppRouterInstance;
    onRefundAction: (order: TOrder, action: TRefundAction) => void;
    onCancelOrder: (order: TOrder) => void;
    /** True while the list is being read again after a refund or cancel answer */
    isRefreshing: boolean;
}

export function getOrderColumns({
    t,
    router,
    onRefundAction,
    onCancelOrder,
    isRefreshing,
}: GetOrderColumnsParams): Column<TOrder>[] {
    return [
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <HashIcon className="w-4" />
                    {t("order_id")}
                </div>
            ),
            accessor: "orderId",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <CalendarIcon className="w-4" />
                    {t("date")}
                </div>
            ),
            accessor: (order) => format(order.createdAt, "do MMM yyyy"),
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <UserIcon className="w-4" />
                    {t("customer")}
                </div>
            ),
            accessor: (order) => (
                <div className="flex items-center gap-3">
                    <Avatar>
                        <AvatarImage src={order.customerId?.profilePhoto} />
                        <AvatarFallback>
                            {order.customerId?.name?.firstName?.charAt(0)}
                            {order.customerId?.name?.lastName?.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="font-medium">
                            {order.customerId?.name?.firstName || "N/A"}{" "}
                            {order.customerId?.name?.lastName}
                        </div>
                        {order.deliveryAddress && <div className="text-xs text-slate-500">
                            {order.deliveryAddress.street || "-"}, {order.deliveryAddress.city || "-"}
                        </div>}
                    </div>
                </div>
            ),
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <CheckCircleIcon className="w-4" />
                    {t("order_status")}
                </div>
            ),
            accessor: (order) =>
                order.orderStatus
                    ?.split("_")
                    ?.map((word) => word.charAt(0) + word.slice(1)?.toLowerCase())
                    ?.join(" "),
        },
        // {
        //     header: (
        //         <div className="text-[#DC3173] flex gap-2 items-center">
        //             <CheckCheckIcon className="w-4" />
        //             {t("payment_status")}
        //         </div>
        //     ),
        //     accessor: (order) =>
        //         order.paymentStatus
        //             ?.split("_")
        //             ?.map((word) => word.charAt(0) + word.slice(1)?.toLowerCase())
        //             ?.join(" "),
        // },
        // {
        //     header: (
        //         <div className="text-[#DC3173] flex gap-2 items-center">
        //             <CheckLine className="w-4" />
        //             {t("refund_status")}
        //         </div>
        //     ),
        //     accessor: (order) =>
        //         order.refundStatus
        //             ?.split("_")
        //             ?.map((word) => word.charAt(0) + word.slice(1)?.toLowerCase())
        //             ?.join(" "),
        // },
        {
            // `/orders` only says *whether* an order was rated; the stars and
            // the comment are on the order's detail page.
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <StarIcon className="w-4" />
                    {t("rating")}
                </div>
            ),
            accessor: (order) =>
                order.isRated ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                        <StarIcon className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                        {t("rated")}
                    </span>
                ) : (
                    <span className="text-xs text-slate-400">{t("not_rated")}</span>
                ),
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <EuroIcon className="w-4" />
                    {t("amount")}
                </div>
            ),
            accessor: (order) =>
                `€${formatPrice(order.payoutSummary?.grandTotal || 0)}`,
        },
        // {
        //     header: (
        //         <div className="text-[#DC3173] flex gap-2 items-center">
        //             <PackageIcon className="w-4" />
        //             {t("items")}
        //         </div>
        //     ),
        //     accessor: (order) =>
        //         order?.items?.map((i, index) => (
        //             <span key={index}>
        //                 {i.name} x {i.itemSummary?.quantity}
        //                 {index < (order.items?.length ?? 0) - 1 ? ", " : ""}
        //             </span>
        //         )),
        // },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center justify-end">
                    <Cog className="w-4" />
                    {t("actions")}
                </div>
            ),
            className: "text-right",
            accessor: (order) => {
                const hasNoPartner = !order.deliveryPartnerId;
                const isDeadlineExpired =
                    order.autoAcceptDeadlineAt &&
                    new Date(order.autoAcceptDeadlineAt).getTime() < Date.now();

                const refundAction = getRefundAction(order);
                const canAssignPartner = hasNoPartner && isDeadlineExpired;

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger>
                            <MoreVertical className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => router.push("/admin/all-orders/" + order.orderId)}
                            >
                                {t("view")}
                            </DropdownMenuItem>

                            {refundAction && (
                                <DropdownMenuItem
                                    disabled={isRefreshing}
                                    onClick={() => onRefundAction(order, refundAction)}
                                >
                                    {t(REFUND_ACTION_LABEL[refundAction])}
                                </DropdownMenuItem>
                            )}

                            {canAdminCancel(order) && (
                                <DropdownMenuItem
                                    disabled={isRefreshing}
                                    onClick={() => onCancelOrder(order)}
                                >
                                    {t("cancel_order")}
                                </DropdownMenuItem>
                            )}

                            {canAssignPartner && (
                                <DropdownMenuItem
                                    onClick={() => {
                                        router.push(`/admin/all-orders/${order.orderId}/nearby-partners`)
                                    }}
                                >
                                    {t("assign_partner") || "Assign Partner"}
                                </DropdownMenuItem>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];
}