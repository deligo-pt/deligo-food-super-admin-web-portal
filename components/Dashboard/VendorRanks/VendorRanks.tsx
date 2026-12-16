"use client";

import ReusableTable, { Column } from "@/components/common/ReusableTable";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "@/hooks/use-translation";
import { deleteVendorRankReq } from "@/services/dashboard/vendor-rank/vendor-rank.service";
import { TMeta } from "@/types";
import { TVendorRank } from "@/types/vendor-rank.type";
import { getRankErrorMessage } from "@/utils/vendor-rank.error";
import { motion } from "framer-motion";
import { Award, MoreVertical, Pencil, PlusIcon, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import VendorRankFormDialog from "./VendorRankFormDialog";

interface IProps {
  ranks: TVendorRank[];
  loadError?: string;
}

const header = (label: string) => (
  <div className="text-[#DC3173] flex gap-2 items-center">{label}</div>
);

export default function VendorRanks({ ranks, loadError }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TVendorRank | null>(null);
  const [deleting, setDeleting] = useState<TVendorRank | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (rank: TVendorRank) => {
    setEditing(rank);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting || isDeleting) return;
    setIsDeleting(true);
    const toastId = toast.loading(t("loading"));
    const result = await deleteVendorRankReq(deleting._id);
    setIsDeleting(false);

    if (result?.success) {
      toast.success(t("rank_deleted"), { id: toastId });
      setDeleting(null);
      router.refresh();
      return;
    }
    toast.error(getRankErrorMessage(result, t, t("something_went_wrong")), {
      id: toastId,
    });
  };

  const columns: Column<TVendorRank>[] = [
    {
      header: header(t("rank_code")),
      accessor: (r) => (
        <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-gray-900">
          <Award className="w-4 h-4 text-[#DC3173]" />
          {r.code}
        </span>
      ),
    },
    { header: header(t("rank_name")), accessor: "name" },
    {
      header: header(t("commission_rate_percent")),
      accessor: (r) => `${r.commissionRate}%`,
    },
    {
      header: header(t("commission_basis")),
      accessor: (r) =>
        r.commissionBasis === "AFTER_VAT" ? t("after_vat") : t("before_vat"),
    },
    {
      header: header(t("min_product_discount_percent")),
      accessor: (r) => `${r.minProductDiscount}%`,
    },
    { header: header(t("revision")), accessor: (r) => r.revision ?? 1 },
    {
      header: header(t("status")),
      accessor: (r) => (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase tracking-wider ${
            r.isActive
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          {r.isActive ? t("active") : t("inactive")}
        </span>
      ),
    },
    {
      header: header(t("actions")),
      accessor: (r) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={t("actions")}
              className="p-1 rounded hover:bg-gray-100"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => openEdit(r)}>
              <Pencil className="w-4 h-4" />
              {t("edit_rank")}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600"
              onClick={() => setDeleting(r)}
            >
              <Trash2 className="w-4 h-4 text-red-600" />
              {t("delete_rank")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const meta: TMeta = {
    page: 1,
    limit: ranks.length || 1,
    total: ranks.length,
    totalPage: 1,
  };

  return (
    <div className="space-y-6 max-w-full">
      <TitleHeader
        title={t("vendor_ranks")}
        subtitle={t("vendor_ranks_subtitle")}
        buttonInfo={{ text: t("create_rank"), onClick: openCreate, icon: PlusIcon }}
      />

      {loadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </p>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white shadow-md rounded-2xl p-4 md:p-6 mb-5 overflow-x-auto"
      >
        <ReusableTable
          data={ranks}
          meta={meta}
          columns={columns}
          getRowKey={(r) => r._id}
          emptyMessage={t("no_ranks_yet")}
        />
      </motion.div>

      <VendorRankFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        rank={editing}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && !isDeleting && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("delete_rank")}
              {deleting ? ` - ${deleting.code} (${deleting.name})` : ""}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("delete_rank_confirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-500"
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
