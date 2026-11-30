/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import ActionButton from "@/components/AgentOrVendorDetails/AgentOrVendorActionButton";
import Section from "@/components/AgentOrVendorDetails/AgentOrVendorSection";
import FleetManagerDetailsDoc, { IFleetDocs } from "@/components/Dashboard/FleetManagers/FleetManagerDetails/FleetManagerDetailsDoc";
import ApproveOrRejectModal from "@/components/Modals/ApproveOrRejectModal";
import DeleteModal from "@/components/Modals/DeleteModal";
import { Button } from "@/components/ui/button";
import { USER_ROLE, USER_STATUS } from "@/consts/user.const";
import { useTranslation } from "@/hooks/use-translation";
import { userSoftDeleteReq } from "@/services/auth/delete-user.service";
import { TDeliveryPartner } from "@/types/delivery-partner.type";
import { TAgent } from "@/types/user.type";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  ArrowLeftCircle,
  BanIcon,
  BriefcaseIcon,
  BuildingIcon,
  Check,
  CheckIcon,
  DownloadIcon,
  EditIcon,
  FileTextIcon,
  MapPinIcon,
  TrashIcon,
  UserIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import FleetRidersTable from "./FleetRiders";
import { TMeta } from "@/types";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import { resendOtpReq } from "@/services/auth/otp.service";
import VerifyOtpModal from "@/components/Modals/VerifyOtpModal";
import ContactNumberVerify from "@/components/common/ContactNumberVerify";
import { formatPtPhone } from "@/utils/ptPhone";
import { DocumentViewer } from "@/components/common/DocumentViewer";

interface IProps {
  /** May this admin verify a landline (plan.md Phase 5). */
  canVerifyPhone?: boolean;
  agentData: {
    meta: TMeta;
    data: {
      agreement : any;
      existingFleetManager: TAgent;
      deliveryPartners: Partial<TDeliveryPartner>[];
    };
  }
}

export default function FleetManagerDetails({ agentData, canVerifyPhone = false }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { meta, data } = agentData;
  // Changing the riders' page: the table shows its loader meanwhile.
  const ridersTransition = useTransition();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [approveStatus, setApproveStatus] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const closeApproveOrRejectModal = (open: boolean) => {
    if (!open) {
      setApproveStatus("");
    }
  };

  const closeDeleteModal = (open: boolean) => {
    if (!open) {
      setShowDeleteModal(false);
    }
  };

  const deleteAgent = async () => {
    const toastId = toast.loading("Deleting Fleet Manager...");
    setIsDeleting(true);

    const result = await userSoftDeleteReq(data?.existingFleetManager?.userId as string);

    if (result?.success) {
      setShowDeleteModal(false);
      toast.success("Fleet Manager deleted successfully!", { id: toastId });
      router.push("/admin/all-fleet-managers");
      return;
    }

    toast.error("Fleet Manager delete failed", { id: toastId });
    setIsDeleting(false);
  };

  const getStatusColor = (status: keyof typeof USER_STATUS) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "SUBMITTED":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const resendOtp = async () => {
    const toastId = toast.loading("Resending OTP...");
    setIsSubmitting(true);

    try {
      const result = (await resendOtpReq({
        email: data?.existingFleetManager?.email,
        role: USER_ROLE.FLEET_MANAGER,
      }));

      if (result.success) {
        toast.success("OTP resent successfully!", { id: toastId });
        setOpen(true);
        setIsSubmitting(false);
        return;
      }
      toast.error(result.message, { id: toastId });
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "OTP resend failed", {
        id: toastId,
      });
      console.log(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <Button
          onClick={() => router.back()}
          variant="link"
          className="inline-flex items-center text-sm gap-2 text-[#DC3173] px-0! py-0 h-4 cursor-pointer"
        >
          <ArrowLeftCircle /> {t("go_back")}
        </Button>
      </div>
      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.5,
        }}
        className="w-full mx-auto bg-gray-50 rounded-xl overflow-hidden shadow-lg"
      >
        <div className="relative bg-linear-to-r from-[#DC3173] to-[#e95b92] p-6 text-white">
          <motion.div
            initial={{
              scale: 0.9,
              opacity: 0,
            }}
            animate={{
              scale: 1,
              opacity: 1,
            }}
            transition={{
              delay: 0.2,
              duration: 0.5,
            }}
            className="absolute top-4 right-4"
          >
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                data?.existingFleetManager?.status,
              )}`}
            >
              {data?.existingFleetManager?.status}
            </span>
          </motion.div>
          <div className="flex items-center gap-4">
            {data?.existingFleetManager?.profilePhoto ? (
              <Image
                src={data?.existingFleetManager?.profilePhoto}
                alt={`${data?.existingFleetManager?.name?.firstName || "Fleet Manager"}`}
                className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-md"
                width={500}
                height={500}
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-white/20 flex items-center justify-center text-white">
                <UserIcon size={40} />
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold">
                {data?.existingFleetManager?.name?.firstName} {data?.existingFleetManager?.name?.lastName}
              </h1>
              <p className="opacity-90">{data?.existingFleetManager?.email}</p>
              {data?.existingFleetManager?.contactNumber && (
                <p className="opacity-90">{formatPtPhone(data?.existingFleetManager?.contactNumber)}</p>
              )}
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-6 border-gray-200">
            <div className="flex flex-wrap justify-end gap-4">
              {!data?.existingFleetManager?.isEmailVerified ? (
                <ActionButton
                  onClick={resendOtp}
                  disabled={isSubmitting}
                  label={t("verify_email")}
                  icon={<Check size={18} />}
                  variant="primary"
                />
              ) :
                <ActionButton
                  onClick={() => router.push("/admin/agent/edit/" + data?.existingFleetManager.userId)}
                  label={t("edit")}
                  icon={<EditIcon size={18} />}
                  variant="primary"
                />}
            </div>
          </div>
          <Section
            title={t("personal_details")}
            icon={<UserIcon size={20} />}
            defaultOpen={true}
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t("full_name")}</p>
                <p className="font-medium">
                  {data?.existingFleetManager?.name?.firstName || "N/A"}{" "}
                  {data?.existingFleetManager?.name?.lastName || ""}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t("email")}</p>
                <p className="font-medium">{data?.existingFleetManager?.email}</p>
              </div>
              <ContactNumberVerify
                owner="fleetManager"
                userId={data?.existingFleetManager?.userId}
                number={data?.existingFleetManager?.contactNumber}
                verified={data?.existingFleetManager?.isContactNumberVerified}
                name={data?.existingFleetManager?.businessDetails?.businessName || [data?.existingFleetManager?.name?.firstName, data?.existingFleetManager?.name?.lastName].filter(Boolean).join(" ")}
                canVerify={canVerifyPhone}
              />
              <div>
                <p className="text-sm text-gray-500">{t("email_verified")}</p>
                <p className={`px-2 py-0.5 w-9 rounded text-sm font-medium ${data?.existingFleetManager?.isEmailVerified
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
                  }`}>
                  {data?.existingFleetManager?.isEmailVerified ? t("yes") : t("no")}
                </p>
              </div>
            </div>
          </Section>
          <Section
            title={t("business_details")}
            icon={<BuildingIcon size={20} />}
            defaultOpen={true}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t("business_name")}</p>
                <p className="font-medium">
                  {data?.existingFleetManager?.businessDetails?.businessName || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">{t("license_number")}</p>
                <p className="font-medium">
                  {data?.existingFleetManager?.businessDetails?.businessLicenseNumber || "N/A"}
                </p>
              </div>
              {data?.existingFleetManager?.businessDetails?.NIF && <div>
                <p className="text-sm text-gray-500">{t("nif")}</p>
                <p className="font-medium">
                  {data?.existingFleetManager?.businessDetails?.NIF || "N/A"}
                </p>
              </div>}
            </div>
          </Section>
          <Section
            title={t("business_location")}
            icon={<MapPinIcon size={20} />}
            defaultOpen={true}
          >
            {data?.existingFleetManager?.businessLocation ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">{t("street_address")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.businessLocation.street || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("postal_code")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.businessLocation.postalCode || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("city")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.businessLocation.city || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("state")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.businessLocation.state || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("country")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.businessLocation.country || "N/A"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 italic">
                {t("no_business_location_provided")}
              </p>
            )}
          </Section>
          <Section
            title={t("bank_details")}
            icon={<BriefcaseIcon size={20} />}
            defaultOpen={true}
          >
            {data?.existingFleetManager?.bankDetails ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">{t("bank_name")}</p>
                  <p className="font-medium">{data?.existingFleetManager?.bankDetails.bankName || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("account_holder")}</p>
                  <p className="font-medium">
                    {data?.existingFleetManager?.bankDetails.accountHolderName || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("iban")}</p>
                  <p className="font-medium">{data?.existingFleetManager?.bankDetails.iban || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">{t("swift_code")}</p>
                  <p className="font-medium">{data?.existingFleetManager?.bankDetails.swiftCode || "N/A"}</p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500 italic">{t("no_bank_details_provided")}</p>
            )}
          </Section>
          <Section
            title={t("activity_logs")}
            icon={<BriefcaseIcon size={20} />}
            defaultOpen={true}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">{t("registered_on")}</p>
                <p className="font-medium">
                  {format(data?.existingFleetManager?.createdAt, "do MMM yyyy")}
                </p>
              </div>
              {data?.existingFleetManager?.submittedForApprovalAt && (
                <div>
                  <p className="text-sm text-gray-500">{t("submitted_on")}</p>
                  <p className="font-medium">
                    {format(data?.existingFleetManager?.submittedForApprovalAt, "do MMM yyyy")}
                  </p>
                </div>
              )}
              {(data?.existingFleetManager?.status === "APPROVED" ||
                data?.existingFleetManager?.status === "REJECTED" ||
                data?.existingFleetManager?.status === "BLOCKED") &&
                data?.existingFleetManager?.approvedOrRejectedOrBlockedAt && (
                  <div>
                    <p className="text-sm text-gray-500">
                      {data?.existingFleetManager?.status.charAt(0).toUpperCase() +
                        data?.existingFleetManager?.status.slice(1)}{" "}
                      On
                    </p>
                    <p className="font-medium">
                      {format(
                        data?.existingFleetManager?.approvedOrRejectedOrBlockedAt,
                        "do MMM yyyy",
                      )}
                    </p>
                  </div>
                )}
              {data?.existingFleetManager?.lastLoginAt && (
                <div>
                  <p className="text-sm text-gray-500">{t("last_logged_on")}</p>
                  <p className="font-medium">
                    {format(data?.existingFleetManager?.lastLoginAt, "do MMM yyyy")}
                  </p>
                </div>
              )}
            </div>
          </Section>
          <Section
            title={t("documents")}
            icon={<FileTextIcon size={20} />}
            defaultOpen={true}
          >
            <div className="w-full">
              <FleetManagerDetailsDoc documents={data?.existingFleetManager?.documents as IFleetDocs} />
            </div>
          </Section>
          {/* agreement section */}
          <Section
            title={t("agreement_document") || "Agreement Document"}
            icon={<FileTextIcon size={20} />}
            defaultOpen={true}
          >
            {data?.agreement?.pdfPath ? (
              <div className="space-y-4">
                {/* Agreement Status Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-gray-200 rounded-lg p-4 bg-gray-50/50">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 text-sm font-mono">
                        ID: {data?.agreement?.agreementId}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${data?.agreement?.status === "SIGNED"
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          : data?.agreement?.status === "PARTY_SIGNED"
                            ? "bg-amber-100 text-amber-800 border border-amber-200"
                            : "bg-gray-100 text-gray-700 border border-gray-200"
                          }`}
                      >
                        {data?.agreement?.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {t("signed_agreement_description") ||
                        "Official signed partnership agreement PDF."}
                    </p>
                  </div>

                  {/* Download Button */}
                  <a
                    href={data?.agreement?.pdfPath}
                    download
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium text-white bg-[#DC3173] hover:bg-[#c22762] transition-colors shadow-xs"
                  >
                    <DownloadIcon size={14} />
                    {t("download") || "Download"}
                  </a>
                </div>

                {/* Embedded Document Viewer with Modal */}
                <DocumentViewer
                  sections={[
                    {
                      key: "agreement",
                      label: t("agreement_preview") || "Agreement Preview",
                      files: data?.agreement.pdfPath,
                    },
                  ]}
                />
              </div>
            ) : (
              <p className="text-gray-500 italic text-sm">
                {t("no_agreement_found") || "No agreement document available."}
              </p>
            )}
          </Section>
          {/* riders table */}
          <Section
            title={t("all_registered_riders")}
            icon={<BriefcaseIcon size={20} />}
            defaultOpen={true}
          >
            <FleetRidersTable riders={data?.deliveryPartners || []} meta={meta} isLoading={ridersTransition[0]} />
            {!!meta?.total && meta?.total > 0 && (
              <div className="px-6 mt-4">
                <PaginationComponent
                  totalPages={meta?.totalPage || 0}
                  keepScroll
                  transition={ridersTransition}
                />
              </div>
            )}
          </Section>
          <div className="mt-8 border-t pt-6 border-gray-200">
            <ActionButton
              onClick={() => router.push("/admin/all-fleet-managers")}
              label={t("go_back")}
              icon={<ArrowLeftCircle />}
              variant="primary"
            />
          </div>
        </div>
        <div className="mb-6 mx-6">
          <div className="flex flex-wrap justify-end gap-4">
            {data?.existingFleetManager?.status === "SUBMITTED" && (
              <>
                <ActionButton
                  onClick={() => setApproveStatus("APPROVED")}
                  label={t("approve")}
                  icon={<CheckIcon size={18} />}
                  variant="success"
                />
                <ActionButton
                  onClick={() => setApproveStatus("REJECTED")}
                  label={t("reject")}
                  icon={<XIcon size={18} />}
                  variant="danger"
                />
              </>
            )}
            {data?.existingFleetManager?.status === "APPROVED" && (
              <ActionButton
                onClick={() => setApproveStatus("BLOCKED")}
                label={t("block")}
                icon={<BanIcon size={18} />}
                variant="warning"
              />
            )}
            {data?.existingFleetManager?.status === "BLOCKED" && (
              <ActionButton
                onClick={() => setApproveStatus("UNBLOCKED")}
                label={t("unblock")}
                icon={<CheckIcon size={18} />}
                variant="primary"
              />
            )}
            {!data?.existingFleetManager?.isDeleted && (
              <ActionButton
                onClick={() => setShowDeleteModal(true)}
                label={t("delete")}
                icon={<TrashIcon size={18} />}
                variant="danger"
              />
            )}
          </div>
        </div>
      </motion.div>

      {/* Verify unverified fleet manager */}
      <VerifyOtpModal
        email={data?.existingFleetManager?.email}
        role={USER_ROLE.FLEET_MANAGER}
        userId={data?.existingFleetManager?.userId}
        open={open}
        onOpenChange={setOpen}
      />

      <ApproveOrRejectModal
        open={!!approveStatus}
        onOpenChange={closeApproveOrRejectModal}
        status={approveStatus as "APPROVED" | "REJECTED"}
        userId={data?.existingFleetManager?.userId}
        userName={`${data?.existingFleetManager?.name?.firstName} ${data?.existingFleetManager?.name?.lastName}`}
      />
      <DeleteModal
        open={showDeleteModal}
        onOpenChange={closeDeleteModal}
        onConfirm={deleteAgent}
        isDeleting={isDeleting}
      />
    </div>
  );
}
