
import { Column } from "@/components/common/ReusableTable";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TOffer } from "@/types/offer.type";
import { isPlatformFreeDelivery } from "@/utils/offer.util";
import { freeDeliveryVendorIds, shortVendorNames } from "@/utils/offerVendors";
import { format } from "date-fns";
import {
    CircleCheckBig,
    Clock,
    Cog,
    Edit3Icon,
    Hourglass,
    MoreVertical,
    PercentIcon,
    StoreIcon,
    TagsIcon,
} from "lucide-react";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

type TFunction = (key: string) => string;

interface GetCampaignColumnsParams {
    t: TFunction;
    lang: string;
    role: string;
    /** Store names for the free delivery offers, by vendor `_id` */
    vendorNames: Record<string, string>;
    router: AppRouterInstance;
    handleStatusInfo: (
        offerId: string,
        offerName: string,
        status: boolean,
    ) => void;
    handleOpenEditModal: (offer: TOffer) => void;
    handleDeleteId: (id: string) => void;
}

export function getCampaignColumns({
    t,
    lang,
    role,
    vendorNames,
    router,
    handleStatusInfo,
    handleOpenEditModal,
    handleDeleteId,
}: GetCampaignColumnsParams): Column<TOffer>[] {
    return [
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <StoreIcon className="w-4" />
                    {t("title")}
                </div>
            ),
            accessor: (offer) => offer?.title?.[lang as 'en' | 'pt'],
        },
        // {
        //     header: (
        //         <div className="text-[#DC3173] flex gap-2 items-center">
        //             <Edit3Icon className="w-4" />
        //             {t("created_by")}
        //         </div>
        //     ),
        //     accessor: (offer) => (
        //         <div>
        //             <div className="font-medium">
        //                 {offer.vendorId?.name?.firstName || offer?.adminId?.name?.firstName || "N/A"}{" "}
        //                 {offer.vendorId?.name?.lastName || offer?.adminId?.name?.lastName}
        //             </div>
        //             <div className="text-xs text-slate-500">
        //                 {offer?.vendorId?.userId || offer?.adminId?.userId || "N/A"}
        //             </div>
        //         </div>
        //     ),
        // },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <TagsIcon className="w-4" />
                    {t("type")}
                </div>
            ),
            accessor: "offerType",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <TagsIcon className="w-4" />
                    {t("scope")}
                </div>
            ),
            accessor: (offer) => offer.eligibility?.scope || "N/A",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <PercentIcon className="w-4" />
                    {t("discount")}
                </div>
            ),
            accessor: (offer) =>
                offer.offerType === "PERCENT"
                    ? `${offer.discountValue}%`
                    : offer.offerType === "FLAT"
                        ? `€${offer.discountValue}`
                        : offer.offerType === "FREE_DELIVERY"
                            ? t("free_delivery")
                            : "N/A",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <StoreIcon className="w-4" />
                    {t("vendor")}
                </div>
            ),
            // Free delivery only: which vendor the coupon is for.
            accessor: (offer) => {
                if (offer.offerType !== "FREE_DELIVERY") return "—";
                const ids = freeDeliveryVendorIds(offer);
                if (!ids.length) return offer.isGlobal ? t("all_vendors") : "—";
                const names = ids.map((id) => vendorNames[id] ?? offer.vendorId?.userId ?? id);
                return (
                    <span className="block max-w-48 truncate" title={names.join(", ")}>
                        {shortVendorNames(names)}
                    </span>
                );
            },
        },
        // {
        //     header: (
        //         <div className="text-[#DC3173] flex gap-2 items-center">
        //             <Clock className="w-4" />
        //             {t("duration")}
        //         </div>
        //     ),
        //     accessor: (offer) =>
        //         offer.validFrom && offer.expiresAt
        //             ? `${format(offer.validFrom, "yyyy-MM-dd")} to ${format(offer.expiresAt, "yyyy-MM-dd")}`
        //             : "N/A",
        // },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <CircleCheckBig className="w-4" />
                    {t("active_status")}
                </div>
            ),
            accessor: (offer) => (offer?.isActive ? "Active" : "Inactive"),
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <Hourglass className="w-4" />
                    {t("expire_status")}
                </div>
            ),
            accessor: (offer) =>
                new Date(offer.expiresAt).getTime() - new Date().getTime() > 0
                    ? "Live"
                    : "Expired",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center justify-end">
                    <Cog className="w-4" />
                    {t("actions")}
                </div>
            ),
            className: "text-right",
            accessor: (offer) => (
                <DropdownMenu>
                    <DropdownMenuTrigger>
                        <MoreVertical className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem
                            onClick={() =>
                                router.push("/admin/all-offers/" + offer._id)
                            }
                        >
                            {t("view")}
                        </DropdownMenuItem>

                        {(role === "ADMIN" || role === "SUPER_ADMIN") && isPlatformFreeDelivery(offer) && (
                            <DropdownMenuItem onClick={() => handleOpenEditModal(offer)}>
                                {t("edit")}
                            </DropdownMenuItem>
                        )}

                        {(role === "ADMIN" || role === "SUPER_ADMIN") && isPlatformFreeDelivery(offer) && (
                            <DropdownMenuItem
                                onClick={() => router.push("/admin/create-new-offer?clone=" + offer._id)}
                            >
                                {t("clone")}
                            </DropdownMenuItem>
                        )}

                        {offer.isActive && (
                            (role === "ADMIN" || role === "SUPER_ADMIN") && offer.offerType !== "BOGO" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            offer._id,
                                            offer.title?.[lang as 'en' | 'pt'] as string,
                                            false,
                                        )
                                    }
                                >
                                    {t("deactivate")}
                                </DropdownMenuItem>
                            )
                        )}

                        {!offer.isActive && (
                            (role === "ADMIN" || role === "SUPER_ADMIN") && offer.offerType !== "BOGO" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            offer._id,
                                            offer.title?.[lang as 'en' | 'pt'] as string,
                                            true,
                                        )
                                    }
                                >
                                    {t("activate")}
                                </DropdownMenuItem>
                            )
                        )}

                        <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => handleDeleteId(offer._id)}
                        >
                            {t("delete")}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];
}