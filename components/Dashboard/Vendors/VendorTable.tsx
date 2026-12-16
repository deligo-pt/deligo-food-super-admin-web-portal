"use client";

import { TApproveRankInfo } from "@/components/Modals/ApproveOrRejectModal";
import { useTranslation } from "@/hooks/use-translation";
import { TVendor } from "@/types/user.type";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { getVendorColumns } from "./VendorColumns";
import ReusableTable from "@/components/common/ReusableTable";
import { TMeta } from "@/types";

interface IProps {
  vendorsResult: {
    vendors: TVendor[];
    meta: TMeta;
  };
  handleStatusInfo: (
    vendorId: string,
    vendorName: string,
    branchName: string,
    status: string,
    /** Vendors/branches: lets the approve dialog ask for a rank. */
    rankInfo?: TApproveRankInfo,
  ) => void;
  handleDeleteId: (id: string) => void;
  rankCodes?: Record<string, string>;
}

export default function VendorTable({
  vendorsResult,
  handleStatusInfo,
  handleDeleteId,
  rankCodes,
}: IProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const columns = getVendorColumns({
    t,
    router,
    handleStatusInfo,
    handleDeleteId,
    rankCodes,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white shadow-md rounded-2xl p-4 md:p-6 mb-2 overflow-x-auto"
    >
      <ReusableTable
        data={vendorsResult?.vendors}
        meta={vendorsResult?.meta}
        columns={columns}
        getRowKey={(row) => row._id}
        emptyMessage={t("no_vendors_found")}
      />
    </motion.div>
  );
}