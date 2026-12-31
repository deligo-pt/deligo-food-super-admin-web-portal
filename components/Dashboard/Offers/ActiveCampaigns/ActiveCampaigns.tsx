"use client";

import CampaignTable from "@/components/Dashboard/Offers/ActiveCampaigns/ActiveCampaignTable";
import OfferStatusUpdateModal from "@/components/Dashboard/Offers/ActiveCampaigns/OfferStatusUpdateModal";
import EditVendorOfferModal from "@/components/Dashboard/Offers/VendorOffers/EditVendorOfferModal";
import AllFilters from "@/components/Filtering/AllFilters";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import DeleteModal from "@/components/Modals/DeleteModal";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { useTranslation } from "@/hooks/use-translation";
import {
  deleteOfferReq,
  updateOfferReq,
} from "@/services/dashboard/offer/offer.service";
import { TMeta } from "@/types";
import { TOffer } from "@/types/offer.type";
import { getSortOptions, SortOptionKey } from "@/utils/sortOptions";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

interface IProps {
  offersResult: { data: TOffer[]; meta?: TMeta };
  /** Store names for the free delivery offers, by vendor `_id` */
  vendorNames: Record<string, string>;
  title: string;
  subtitle?: string;
  showFilters?: boolean;
}

const sortFields = ["newest", "oldest"] as SortOptionKey[];

export default function ActiveCampaigns({
  offersResult,
  vendorNames,
  showFilters,
  title,
  subtitle,
}: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const sortOptions = getSortOptions(t, sortFields);
  const [deleteId, setDeleteId] = useState("");
  const [selectedOffer, setSelectedOffer] = useState<TOffer | null>(null);
  const [statusInfo, setStatusInfo] = useState({
    offerId: "",
    offerName: "",
    status: false,
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [buttonDisabled, setButtonDisabled] = useState(false);

  const filterOptions = [
    {
      label: "active_status",
      key: "activeStatus",
      placeholder: t("select_status"),
      type: "select",
      items: [
        {
          label: t("active"),
          value: "ACTIVE",
        },
        {
          label: t("inactive"),
          value: "INACTIVE",
        },
      ],
    },
    {
      label: "validity_status",
      key: "validStatus",
      placeholder: t("select_status"),
      type: "select",
      items: [
        {
          label: t("valid"),
          value: "VALID",
        },
        {
          label: t("expired"),
          value: "EXPIRED",
        },
      ],
    },
  ];

  const handleStatusInfo = (
    offerId: string,
    offerName: string,
    status: boolean,
  ) => setStatusInfo({ offerId, offerName, status });

  const handleOpenEditModal = (offer: TOffer) => setSelectedOffer(offer);

  const closeStatusUpdateModal = (open: boolean) => {
    if (!open) {
      setStatusInfo({
        offerId: "",
        offerName: "",
        status: false,
      });
    }
  };

  const handleUpdateStatus = async () => {
    const toastId = toast.loading("Updating offer...");
    setButtonDisabled(true);

    const result = await updateOfferReq(statusInfo.offerId, {
      isActive: statusInfo.status,
    });

    if (result.success) {
      toast.success(result.message || "Offer updated successfully!", {
        id: toastId,
      });
      closeStatusUpdateModal(false);
      router.refresh();
      setButtonDisabled(false);
      return;
    }

    toast.error(result.message || "Offer update failed", { id: toastId });
    console.log(result);
    setButtonDisabled(false);
  };

  const closeDeleteModal = (open: boolean) => {
    if (!open) {
      setDeleteId("");
    }
  };

  const handleDeleteId = (id: string) => setDeleteId(id);

  const handleDeleteCampaign = async () => {
    const toastId = toast.loading("Deleting Offer...");
    setIsDeleting(true);

    const result = await deleteOfferReq(deleteId);

    if (result.success) {
      toast.success(result.message || "Offer deleted successfully!", {
        id: toastId,
      });
      router.refresh();
      closeDeleteModal(false);
      return;
    }

    toast.error(result.message || "Offer delete failed", { id: toastId });
    console.log(result);
    setIsDeleting(false);
  };

  return (
    <div className="space-y-6 max-w-full">
      {/* Page Title */}
      <TitleHeader title={t(`${title}`)} subtitle={t(`${subtitle}`)} />

      {/* Filters */}
      <AllFilters
        sortOptions={sortOptions}
        {...(showFilters && { filterOptions })}
      />

      {/* Campaign Table */}
      <CampaignTable
        offers={offersResult?.data || []}
        vendorNames={vendorNames}
        meta={offersResult?.meta as TMeta}
        handleStatusInfo={handleStatusInfo}
        handleOpenEditModal={handleOpenEditModal}
        handleDeleteId={handleDeleteId}
      />

      {/* Pagination */}
      {!!offersResult?.meta?.totalPage && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="px-4 md:px-6"
        >
          <PaginationComponent
            totalPages={offersResult?.meta?.totalPage as number}
          />
        </motion.div>
      )}

      {/* Edit Modal */}
      {selectedOffer && (
        <EditVendorOfferModal
          key={selectedOffer._id}
          open={!!selectedOffer}
          onOpenChange={(open) => !open && setSelectedOffer(null)}
          offer={selectedOffer}
        />
      )}

      {/* Status Update Modal */}
      {statusInfo.offerId && (
        <OfferStatusUpdateModal
          open={!!statusInfo.offerId}
          onOpenChange={closeStatusUpdateModal}
          onConfirm={handleUpdateStatus}
          statusInfo={statusInfo}
          buttonDisabled={buttonDisabled}
        />
      )}

      {/* Delete Modal */}
      <DeleteModal
        open={!!deleteId}
        onOpenChange={closeDeleteModal}
        onConfirm={handleDeleteCampaign}
        isDeleting={isDeleting}
      />
    </div>
  );
}
