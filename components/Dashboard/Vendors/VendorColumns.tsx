
import { TApproveRankInfo } from "@/components/Modals/ApproveOrRejectModal";
import { Column } from "@/components/common/ReusableTable";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TVendor } from "@/types/user.type";
import {
    Award,
    CircleCheckBig,
    Cog,
    IdCard,
    Mail,
    MoreVertical,
    Phone,
} from "lucide-react";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

type TFunction = (key: string) => string;

interface GetVendorColumnsParams {
    t: TFunction;
    router: AppRouterInstance;
    handleStatusInfo: (
        vendorId: string,
        vendorName: string,
        branchName: string,
        status: string,
        /** Vendors/branches: lets the approve dialog ask for a rank. */
        rankInfo?: TApproveRankInfo,
    ) => void;
    handleDeleteId: (id: string) => void;
    /** rankId -> rank code, for the Rank column. */
    rankCodes?: Record<string, string>;
}

export function getVendorColumns({
    t,
    router,
    handleStatusInfo,
    handleDeleteId,
    rankCodes = {},
}: GetVendorColumnsParams): Column<TVendor>[] {
    return [
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <IdCard className="w-4" />
                    {t("business_branch_name") || "Business / Branch Name"}
                </div>
            ),
            // A branch shows its own name and, under it, the vendor it belongs to
            // (`businessName` is the vendor's name on a branch). Sheet row 32.
            accessor: (row) => {
                if (row.role === "VENDOR") return row.businessDetails?.businessName || "N/A";
                const branch = row.businessDetails?.branchName?.trim();
                const vendor = row.businessDetails?.businessName?.trim();
                return (
                    <div className="min-w-0">
                        <p className={branch ? "font-medium text-gray-900" : "italic text-gray-400"}>
                            {branch || t("no_branch_name_yet")}
                        </p>
                        {vendor && (
                            <p className="text-xs text-gray-500">
                                {t("branch_of_vendor").replace("{vendor}", () => vendor)}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <Mail className="w-4" />
                    {t("email")}
                </div>
            ),
            accessor: "email",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <Mail className="w-4" />
                    {t("type")}
                </div>
            ),
            accessor: (row) => row.businessDetails?.businessTypeSlug === 'store' ? t("store") : row.businessDetails?.businessTypeSlug === 'restaurant' ? t("restaurant") : "N/A",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <Phone className="w-4" />
                    {t("phone")}
                </div>
            ),
            accessor: (row) => row.contactNumber || "N/A",
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <Award className="w-4" />
                    {t("rank")}
                </div>
            ),
            accessor: (row) => {
                const code =
                    (row.rankId && rankCodes[row.rankId]) || row.agreedTerms?.rankCode;
                return (
                    <div className="flex flex-col items-start gap-1">
                        {code ? (
                            <span className="rounded-md bg-[#DC3173]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#DC3173]">
                                {code}
                            </span>
                        ) : (
                            <span className="text-gray-400">—</span>
                        )}
                        {row.hasPendingRankAgreement && (
                            <span className="whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                {t("resign_pending")}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center">
                    <CircleCheckBig className="w-4" />
                    {t("status")}
                </div>
            ),
            accessor: (row) => (row.isDeleted ? "Deleted" : row.status),
        },
        {
            header: (
                <div className="text-[#DC3173] flex gap-2 items-center justify-end">
                    <Cog className="w-4" />
                    {t("actions")}
                </div>
            ),
            className: "text-right",
            accessor: (vendor) => {
                if (vendor.isDeleted) return null;

                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger>
                            <MoreVertical className="h-4 w-4" />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuItem
                                onClick={() => router.push("/admin/vendor/" + vendor.userId)}
                            >
                                {t("view")}
                            </DropdownMenuItem>

                            {vendor.status === "SUBMITTED" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            vendor.userId as string,
                                            vendor.businessDetails?.businessName as string,
                                            vendor.businessDetails?.branchName as string,
                                            "APPROVED",
                                            { role: vendor.role, currentRankId: vendor.rankId },
                                        )
                                    }
                                >
                                    {t("approve")}
                                </DropdownMenuItem>
                            )}

                            {vendor.status === "SUBMITTED" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            vendor.userId as string,
                                            vendor.businessDetails?.businessName as string,
                                            vendor.businessDetails?.branchName as string,
                                            "REJECTED",
                                        )
                                    }
                                >
                                    {t("reject")}
                                </DropdownMenuItem>
                            )}

                            {vendor.status === "APPROVED" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            vendor.userId as string,
                                            vendor.businessDetails?.businessName as string,
                                            vendor.businessDetails?.branchName as string,
                                            "BLOCKED",
                                        )
                                    }
                                >
                                    {t("block")}
                                </DropdownMenuItem>
                            )}

                            {vendor.status === "BLOCKED" && (
                                <DropdownMenuItem
                                    onClick={() =>
                                        handleStatusInfo(
                                            vendor.userId as string,
                                            vendor.businessDetails?.businessName as string,
                                            vendor.businessDetails?.branchName as string,
                                            "UNBLOCKED",
                                        )
                                    }
                                >
                                    {t("unblock")}
                                </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDeleteId(vendor.userId)}
                            >
                                {t("delete")}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];
}