"use client";

import SettingsCard from "@/components/Dashboard/Settings/GlobalSettings/SettingsCard";
import SettingsInput from "@/components/Dashboard/Settings/GlobalSettings/SettingsInput";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";
import {
  createGlobalSettingsReq,
  updateGlobalSettingsReq,
} from "@/services/dashboard/global-settings/global-settings.service";
import { TGlobalSettings } from "@/types/global-settings.type";
import { TTax } from "@/types/tax.type";
import { globalSettingsSchema } from "@/validations/settings/global-settings/global-settings.validation";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  EuroIcon,
  FormInput,
  Gift,
  LogsIcon,
  Package,
  Percent,
  Receipt,
  Save,
  Truck,
} from "lucide-react";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FieldErrors, useForm } from "react-hook-form";
import { toast } from "sonner";
import z from "zod";
import { cn } from "@/lib/utils";
import { FileUploadZone } from "./FileUploadZone";
import { useImageUploads } from "@/utils/useImageUploads";
import VendorRanksPosSettings from "./VendorRanksPosSettings";
import SmallOrderFeeSettings, { SmallOrderFeeConfirmDialog, TSmallOrderFeeValues } from "./SmallOrderFeeSettings ";

type TGlobalSettingsForm = z.infer<typeof globalSettingsSchema>;

const TABS = [
  {
    id: "delivery",
    labelKey: "delivery_pricing",
    icon: Truck,
  },
  {
    id: "commission",
    labelKey: "commissions_and_fees",
    icon: Percent,
  },
  {
    id: "agreements",
    labelKey: "agreements",
    icon: FormInput,
  },
  {
    id: "order",
    labelKey: "order_rules",
    icon: Package,
  },
  { id: "small-order-fee", labelKey: "small_order_fee", icon: Receipt },
  {
    id: "products",
    labelKey: "products",
    icon: Gift,
  },
  {
    id: "vendor-ranks-pos",
    labelKey: "vendor_ranks_and_pos",
    icon: CreditCard,
  },
  {
    id: "activity-logs",
    labelKey: "activity_logs_retention",
    icon: LogsIcon,
  },
  {
    id: "cancellation",
    labelKey: "cancellation_and_refunds",
    icon: Clock,
  },
  {
    id: "ingredients",
    labelKey: "ingredients_delivery_charges",
    icon: Gift,
  },
] as const;

type TabId = (typeof TABS)[number]["id"];



/** The server refused the save only because it doesn't know the prep-time field. */
function refusesPrepTime(result: { message?: string; data?: unknown }): boolean {
  const text = `${result.message ?? ""} ${JSON.stringify(result.data ?? "")}`;
  return /Unrecognized key/i.test(text) && text.includes("defaultPreparationTimeMinutes");
}
/** Choices for Order Rules → Default Preparation Time, in minutes. */
const PREP_TIME_OPTIONS = [10, 15, 20];
/** Choices for Order Rules → Customer Nearest Vendor Radius, in km. */
const VENDOR_RADIUS_OPTIONS_KM = [5, 10, 15];

export default function GlobalSettings({
  settingsResult: settings,
  taxRates,
}: {
  settingsResult: TGlobalSettings;
  taxRates: TTax[];
}) {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );
  // ?tab=<id> opens that tab (e.g. the POS charges page links to vendor-ranks-pos).
  const tabParam = useSearchParams().get("tab");
  const [activeTab, setActiveTab] = useState<TabId>(
    () => TABS.find((tab) => tab.id === tabParam)?.id ?? "delivery",
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingData, setPendingData] = useState<TGlobalSettingsForm | null>(null);

  // Reusable image uploads (add any new key here)
  const {
    handleUpload,
    clearImage,
    getImage,
    isUploading,
  } = useImageUploads({
    deligoSignatureUrl: settings?.agreement?.deligoSignatureUrl || null,
    deligoCompanyStampUrl: settings?.agreement?.deligoCompanyStampUrl || null,
    defaultImageUrl: settings?.product?.defaultImageUrl || null,
  });

  // refs for file inputs (still needed for clearing native input)
  const signatureFileRef = useRef<HTMLInputElement | null>(null);
  const stampFileRef = useRef<HTMLInputElement | null>(null);
  const defaultProductImageRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<TGlobalSettingsForm>({
    resolver: zodResolver(globalSettingsSchema),
    values: {
      // delivery
      deliveryChargePerKm: settings?.delivery?.chargePerKm || 0,
      baseDeliveryCharge: settings?.delivery?.baseCharge || 0,
      chargePerKmBeyondThreshold: settings?.delivery?.chargePerKmBeyondThreshold || 0,
      distanceThresholdKm: settings?.delivery?.distanceThresholdKm || 0,
      deliveryVatRate: settings?.delivery?.vatRate || 0,

      // commission
      // platformCommissionPercent: settings?.commission?.platformPercent || 0,
      // platformVatRate: settings?.commission?.platformVatRate || 0,
      fleetManagerCommissionPercent: settings?.commission?.fleetManagerPercent || 0,
      serviceCharge: settings?.commission?.serviceCharge || 0,
      serviceChargeVatRate: settings?.commission?.serviceChargeVatRate || 0,

      // agreements
      // deligoSignatureUrl: settings?.agreement?.deligoSignatureUrl || undefined,
      deligoSignatoryName: settings?.agreement?.deligoSignatoryName || undefined,
      deligoSignatoryRole: settings?.agreement?.deligoSignatoryRole || undefined,
      // deligoCompanyStampUrl: settings?.agreement?.deligoSignatureUrl || undefined,

      // order
      customerNearestVendorRadiusKm: settings?.order?.nearestVendorRadiusKm || 0,
      cancelTimeLimitMinutes: settings?.order?.cancelTimeLimitMinutes || 0,
      autoAcceptTimeoutMinutes: settings?.order?.autoAcceptTimeoutMinutes || 0,
      autoDispatchLeadMinutes: settings?.order?.autoDispatchLeadMinutes || 0,
      // preparationExtensionMinutes: settings?.order?.preparationExtensionMinutes || 0,
      pickupRadiusMeters: settings?.order?.pickupRadiusMeters || 0,
      etaMinutesPerKm: settings?.order?.etaMinutesPerKm || 4.0,
      etaBufferMinutes: settings?.order?.etaBufferMinutes || 8,
      defaultPreparationTimeMinutes: settings?.order?.defaultPreparationTimeMinutes,
      // small order fee
      smallOrderFeeEnabled: settings?.order?.smallOrderFee?.isEnabled ?? false,
      smallOrderFeeThreshold: settings?.order?.smallOrderFee?.threshold ?? 0,
      smallOrderFeeAmount: settings?.order?.smallOrderFee?.fee ?? 0,
      smallOrderFeeIsTaxable: settings?.order?.smallOrderFee?.isTaxable ?? false,
      smallOrderFeeTaxPercentage: settings?.order?.smallOrderFee?.taxPercentage ?? 0,

      // activity logs retention
      archiveAfterMonths: settings?.activityLogRetention?.archiveAfterMonths || 12,
      deleteAfterMonths: settings?.activityLogRetention?.deleteAfterMonths || 18,
      batchSize: settings?.activityLogRetention?.batchSize || 500,

      // ingredients and delivery charges
      deliveryChargeInsideLisbon: settings?.ingredientsOrder?.deliveryChargeInsideLisbon || 20,
      deliveryChargeInsideLisbonVatRate: settings?.ingredientsOrder?.deliveryChargeInsideLisbonVatRate || 0,
      deliveryChargeOutsideLisbon: settings?.ingredientsOrder?.deliveryChargeOutsideLisbon || 30,
      deliveryChargeOutsideLisbonVatRate: settings?.ingredientsOrder?.deliveryChargeOutsideLisbonVatRate || 0,
    },
  });

  const saveSettings = async (data: TGlobalSettingsForm) => {
    setIsSaving(true);
    const toastId = toast.loading("Saving global settings...");

    const payload = {
      delivery: {
        chargePerKm: data.deliveryChargePerKm,
        distanceThresholdKm: data.distanceThresholdKm,
        ...(data?.chargePerKmBeyondThreshold && { chargePerKmBeyondThreshold: data.chargePerKmBeyondThreshold }),
        baseCharge: data.baseDeliveryCharge,
        vatRate: data.deliveryVatRate,
      },
      commission: {
        // platformPercent: data.platformCommissionPercent,
        // platformVatRate: data.platformVatRate,
        fleetManagerPercent: data.fleetManagerCommissionPercent,
        serviceCharge: data.serviceCharge,
        serviceChargeVatRate: data.serviceChargeVatRate,
      },
      agreement: {
        // deligoSignatureUrl: uploadedSignatureUrl,
        deligoSignatureUrl: getImage("deligoSignatureUrl"),
        deligoSignatoryName: data.deligoSignatoryName,
        deligoSignatoryRole: data.deligoSignatoryRole,
        deligoCompanyStampUrl: getImage("deligoCompanyStampUrl"),
        // ...(partyStamp && { deligoCompanyStampUrl: partyStamp }),
      },
      activityLogRetention: {
        archiveAfterMonths: data.archiveAfterMonths,
        deleteAfterMonths: data.deleteAfterMonths,
        batchSize: data.batchSize,
      },
      order: {
        nearestVendorRadiusKm: data.customerNearestVendorRadiusKm,
        cancelTimeLimitMinutes: data.cancelTimeLimitMinutes,
        autoAcceptTimeoutMinutes: data.autoAcceptTimeoutMinutes,
        autoDispatchLeadMinutes: data.autoDispatchLeadMinutes,
        // preparationExtensionMinutes: data.preparationExtensionMinutes,
        ...(data.pickupRadiusMeters && { pickupRadiusMeters: data.pickupRadiusMeters }),
        etaMinutesPerKm: data.etaMinutesPerKm,
        etaBufferMinutes: data.etaBufferMinutes,
        ...(data.defaultPreparationTimeMinutes !== undefined && {
          defaultPreparationTimeMinutes: data.defaultPreparationTimeMinutes,
        }),
        smallOrderFee: {
          isEnabled: data.smallOrderFeeEnabled,
          threshold: data.smallOrderFeeThreshold,
          fee: data.smallOrderFeeAmount,
          isTaxable: data.smallOrderFeeIsTaxable,
          taxPercentage: data.smallOrderFeeTaxPercentage,
        },
      },
      product: {
        defaultImageUrl: getImage("defaultImageUrl"),
      },
      ingredientsOrder: {
        deliveryChargeInsideLisbon: data.deliveryChargeInsideLisbon,
        deliveryChargeInsideLisbonVatRate: data.deliveryChargeInsideLisbonVatRate,
        deliveryChargeOutsideLisbon: data.deliveryChargeOutsideLisbon,
        deliveryChargeOutsideLisbonVatRate: data.deliveryChargeOutsideLisbonVatRate,
      },
    } as Partial<TGlobalSettings>;

    const send = (body: Partial<TGlobalSettings>) =>
      settings._id ? updateGlobalSettingsReq(body) : createGlobalSettingsReq(body);

    let result = await send(payload);

    // A server without `order.defaultPreparationTimeMinutes` (test API on
    // 2 Dec 2026) refuses the whole save with "Unrecognized key(s) in object:
    // 'defaultPreparationTimeMinutes'". Save the rest without it and say so.
    let prepTimeSkipped = false;
    if (!result.success && refusesPrepTime(result) && payload.order) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { defaultPreparationTimeMinutes: _skipped, ...order } = payload.order;
      result = await send({ ...payload, order } as Partial<TGlobalSettings>);
      prepTimeSkipped = result.success;
    }

    if (result.success) {
      if (prepTimeSkipped) {
        toast.warning(t("order_default_preparation_time_not_supported"), {
          id: toastId,
          duration: 10000,
        });
        setIsSaving(false);
        setSaveStatus("success");
        setTimeout(() => setSaveStatus("idle"), 3000);
        return;
      }
      lastSavedPrepTime.current = data.defaultPreparationTimeMinutes;
      toast.success(result.message || "Global settings saved successfully!", {
        id: toastId,
      });
      setIsSaving(false);
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 3000);
      return;
    }

    if (result?.data?.errorSources) {
      result?.data?.errorSources?.map((err: { path: string, message: string }) => (
        toast.error(err?.message, { id: toastId })
      ));
      setIsSaving(false);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
      return;
    } else {
      toast.error(result.message || "Global settings save failed", {
        id: toastId,
      });
    }
    console.log(result);
    setIsSaving(false);
    setSaveStatus("error");
    setTimeout(() => setSaveStatus("idle"), 3000);
    return;

  };

  const smallFeeFromForm = (d: TGlobalSettingsForm): TSmallOrderFeeValues => ({
    isEnabled: d.smallOrderFeeEnabled,
    threshold: d.smallOrderFeeThreshold,
    fee: d.smallOrderFeeAmount,
    isTaxable: d.smallOrderFeeIsTaxable,
    taxPercentage: d.smallOrderFeeTaxPercentage,
  });

  const lastSavedPrepTime = useRef(settings?.order?.defaultPreparationTimeMinutes);

  const lastSavedFee = useRef<TSmallOrderFeeValues>({
    isEnabled: settings?.order?.smallOrderFee?.isEnabled ?? false,
    threshold: settings?.order?.smallOrderFee?.threshold ?? 0,
    fee: settings?.order?.smallOrderFee?.fee ?? 0,
    isTaxable: settings?.order?.smallOrderFee?.isTaxable ?? false,
    taxPercentage: settings?.order?.smallOrderFee?.taxPercentage ?? 0,
  });

  const hasSmallFeeChanged = (d: TGlobalSettingsForm) => {
    const a = smallFeeFromForm(d);
    const b = lastSavedFee.current;
    return (Object.keys(a) as (keyof TSmallOrderFeeValues)[]).some((k) => a[k] !== b[k]);
  };

  // only ask for confirmation when the small order fee itself changed
  const handleFormSubmit = (data: TGlobalSettingsForm) => {
    // An empty value is not sent, so emptying a saved one would change nothing.
    if (data.defaultPreparationTimeMinutes === undefined && lastSavedPrepTime.current !== undefined) {
      const message = "Default Preparation Time is required";
      form.setError("defaultPreparationTimeMinutes", { message });
      setActiveTab("order");
      toast.error(message);
      return;
    }
    if (hasSmallFeeChanged(data)) {
      setPendingData(data);
      setConfirmOpen(true);
      return;
    }
    return saveSettings(data);
  };

  const handleConfirmSave = async () => {
    if (!pendingData) return;
    await saveSettings(pendingData);
    setConfirmOpen(false);
    setPendingData(null);
  };

  // invalid fields on an unmounted tab: jump there and say why
  const handleInvalid = (errors: FieldErrors<TGlobalSettingsForm>) => {
    if (Object.keys(errors).some((k) => k.startsWith("smallOrderFee"))) {
      setActiveTab("small-order-fee");
    }
    if (Object.keys(errors)[0] === "defaultPreparationTimeMinutes") {
      setActiveTab("order");
    }
    const first = Object.values(errors)[0] as { message?: string } | undefined;
    toast.error(first?.message || "Please fix the highlighted errors.");
  };

  return (
    <div className="min-h-screen">
      <Form {...form}>
        <form
          noValidate
          onSubmit={(event) => {
            void form.handleSubmit(handleFormSubmit, handleInvalid)(event);
          }}
        >
          {/* Header */}
          <TitleHeader
            title={t("global_settings")}
            subtitle={t("manage_your_platform_core_configuration")}
            extraComponent={
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="submit"
                disabled={isSaving}
                className={cn(
                  "relative overflow-hidden group flex items-center justify-center gap-2 px-8 py-3 rounded-xl font-bold text-[#DC3173] transition-all",
                  isSaving
                    ? "bg-white/50 cursor-wait"
                    : "bg-white hover:bg-white/90 cursor-pointer",
                )}
              >
                {isSaving ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>{t("saving")}</span>
                  </>
                ) : saveStatus === "success" ? (
                  <>
                    <CheckCircle2 size={20} />
                    <span>{t("saved")}</span>
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    <span>{t("save_changes")}</span>
                  </>
                )}
              </motion.button>
            }
          />

          {/* Tabs + Content Layout */}
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            {/* SIDEBAR TABS (Desktop) + Horizontal Tabs (Mobile) */}
            <div className="lg:w-64 shrink-0">
              {/* Mobile: Horizontal scrollable tabs */}
              <div className="lg:hidden overflow-x-auto pb-2 -mx-1 px-1">
                <div className="flex gap-2 min-w-max">
                  {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap",
                          isActive
                            ? "bg-[#DC3173] text-white shadow-md shadow-[#DC3173]/25"
                            : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200",
                        )}
                      >
                        <Icon size={16} />
                        {t(tab.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Desktop: Vertical sidebar tabs */}
              <div className="hidden lg:flex flex-col gap-1.5 sticky top-6">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        "group relative flex items-center gap-3 px-4 py-3.5 rounded-xl text-left transition-all duration-200",
                        isActive
                          ? "bg-[#DC3173]/10 text-[#DC3173] font-semibold"
                          : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                      )}
                    >
                      {/* Active indicator bar */}
                      {isActive && (
                        <motion.div
                          layoutId="activeTabIndicator"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#DC3173] rounded-r-full"
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 30,
                          }}
                        />
                      )}

                      <div
                        className={cn(
                          "flex items-center justify-center w-9 h-9 rounded-lg transition-colors",
                          isActive
                            ? "bg-[#DC3173] text-white"
                            : "bg-gray-100 text-gray-500 group-hover:bg-gray-200",
                        )}
                      >
                        <Icon size={18} />
                      </div>
                      <span className="text-sm">{t(tab.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CONTENT AREA */}
            <div className="flex-1 min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* Delivery Pricing */}
                  {activeTab === "delivery" && (
                    <SettingsCard
                      title={t("delivery_pricing")}
                      description={t("configure_base_rates_distance")}
                      icon={EuroIcon}
                      delay={0}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="baseDeliveryCharge"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("delivery_service_fee")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                  suffix="€"
                                  min={0}
                                  description={t("base_fee_charged_for_every_delivery") || "Base fee charged for every delivery order"}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="distanceThresholdKm"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("distanceThresholdKm")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                  suffix="km"
                                  min={0}
                                  description={t("distance_up_to_which_base_rate_applies") || "Distance up to which the standard per-km rate applies"}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="deliveryChargePerKm"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("charge_per_km")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                  suffix="€"
                                  min={0}
                                  description={t("rate_charged_per_km_within_threshold") || "Rate charged per km within the distance threshold"}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="chargePerKmBeyondThreshold"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("chargePerKmBeyondThreshold")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                  suffix="€"
                                  min={0}
                                  description={t("rate_charged_per_km_beyond_threshold") || "Rate charged per km beyond the distance threshold"}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="deliveryVatRate"
                          render={({ field }) => (
                            <FormItem className="col-span-2 w-full">
                              <FormLabel>{t("delivery_vat_rate")}</FormLabel>
                              <FormControl>
                                <Select
                                  value={field.value?.toString() ?? ""}
                                  onValueChange={(value) =>
                                    field.onChange(parseFloat(value))
                                  }
                                >
                                  <SelectTrigger className="w-full">
                                    <SelectValue
                                      placeholder={t("delivery_vat_rate")}
                                    />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {taxRates.map((tax) => (
                                      <SelectItem
                                        key={tax?.taxRate}
                                        value={tax?.taxRate.toString()}
                                      >
                                        {tax?.taxRate}%
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </SettingsCard>
                  )}

                  {/* Commission & Fees */}
                  {activeTab === "commission" && (
                    <SettingsCard
                      title={t("commissions_and_fees")}
                      description={t("set_platform_earnings_tax_rates")}
                      icon={Percent}
                      delay={0}
                    >
                      <div className="space-y-4">
                        {/* <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="platformCommissionPercent"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("platform_commission")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) =>
                                      field.onChange(parseFloat(e.target.value))
                                    }
                                    suffix="%"
                                    min={0}
                                    max={100}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="platformVatRate"
                            render={({ field }) => (
                              <FormItem className="w-full">
                                <FormLabel>{t("platform_vat")}</FormLabel>
                                <FormControl>
                                  <Select
                                    value={field.value?.toString() ?? ""}
                                    onValueChange={(value) =>
                                      field.onChange(parseFloat(value))
                                    }
                                  >
                                    <SelectTrigger className="w-full">
                                      <SelectValue
                                        placeholder={t("platform_vat")}
                                      />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {taxRates.map((tax) => (
                                        <SelectItem
                                          key={tax?.taxRate}
                                          value={tax?.taxRate.toString()}
                                        >
                                          {tax?.taxRate}%
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div> */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="fleetManagerCommissionPercent"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("fleet_manager_commission")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) =>
                                      field.onChange(parseFloat(e.target.value))
                                    }
                                    suffix="%"
                                    description="Percentage paid to fleet manager"
                                    min={0}
                                    max={100}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="serviceCharge"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("service_charge")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="€"
                                    min={0}
                                    description={t("fixed_service_fee_added_to_orders") || "Fixed service fee added to customer orders"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="serviceChargeVatRate"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("service_charge_vat_rate")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="%"
                                    min={0}
                                    description={t("vat_applied_on_service_charge") || "VAT percentage applied on the service charge"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </SettingsCard>
                  )}

                  {/* Agreements */}
                  {activeTab === "agreements" && (
                    <SettingsCard
                      title={t("agreements")}
                      description={t("set_agreements_related_urls_nd_infos")}
                      icon={Percent}
                      delay={0}
                    >
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="deligoSignatoryName"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deligo_signatory_name")}
                                    type="text"
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(e.target.value)}
                                    description={t("deligo_signatory_name_for_agreement")}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="deligoSignatoryRole"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deligo_signatory_role")}
                                    type="text"
                                    value={field.value ?? ""}
                                    onChange={(e) => field.onChange(e.target.value)}
                                    description={t("deligo_signatory_role_in_agreement")}
                                  />
                                </FormControl>

                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <FileUploadZone
                          inputRef={signatureFileRef}
                          onChange={(e) => handleUpload(e, "deligoSignatureUrl")}
                          isLoading={isUploading("deligoSignatureUrl")}
                          previewUrl={getImage("deligoSignatureUrl")}
                          onClear={() => {
                            clearImage("deligoSignatureUrl");
                            if (signatureFileRef.current) signatureFileRef.current.value = "";
                          }}
                          label={t("deligo_signature_url")}
                        />

                        <FileUploadZone
                          inputRef={stampFileRef}
                          onChange={(e) => handleUpload(e, "deligoCompanyStampUrl")}
                          isLoading={isUploading("deligoCompanyStampUrl")}
                          previewUrl={getImage("deligoCompanyStampUrl")}
                          onClear={() => {
                            clearImage("deligoCompanyStampUrl");
                            if (stampFileRef.current) stampFileRef.current.value = "";
                          }}
                          label={t("deligo_company_stamp_url")}
                          optional
                        />
                        {/* <FormField
                          control={form.control}
                          name="deligoSignatureUrl"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("deligo_signature_url")}
                                  type="url"
                                  value={field.value ?? ""}
                                  onChange={(e) => field.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="deligoCompanyStampUrl"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("deligo_company_stamp_url")}
                                  type="url"
                                  value={field.value ?? ""}
                                  onChange={(e) => field.onChange(e.target.value)}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        /> */}
                      </div>
                    </SettingsCard>
                  )}

                  {/* Order Rules */}
                  {activeTab === "order" && (
                    <SettingsCard
                      title={t("order_rules")}
                      description={t("define_constraints_for_customer_orders")}
                      icon={Package}
                      delay={0}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="customerNearestVendorRadiusKm"
                          render={({ field, fieldState }) => {
                            // A radius saved earlier that isn't one of the choices stays listed, so it isn't lost.
                            const saved = settings?.order?.nearestVendorRadiusKm;
                            const options = [
                              ...new Set([...VENDOR_RADIUS_OPTIONS_KM, ...(saved ? [saved] : [])]),
                            ].sort((a, b) => a - b);
                            return (
                              <FormItem className="gap-0 content-start">
                                <FormLabel className="block text-sm font-semibold text-gray-700 mb-1.5">
                                  {t("customer_nearest_vendor_radius")}
                                </FormLabel>
                                <Select
                                  value={field.value ? field.value.toString() : ""}
                                  onValueChange={(value) => {
                                    // The Select sends "" by itself when its options redraw (a language change).
                                    if (value) field.onChange(Number(value));
                                  }}
                                >
                                  <FormControl>
                                    <SelectTrigger
                                      ref={field.ref}
                                      onBlur={field.onBlur}
                                      data-testid="nearest-vendor-radius"
                                      className="w-full h-auto! rounded-xl border-gray-200 bg-gray-50 px-4 py-2.5 shadow-sm sm:text-sm"
                                    >
                                      <SelectValue placeholder={t("customer_nearest_vendor_radius_placeholder")} />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {options.map((km) => (
                                      <SelectItem key={km} value={km.toString()}>
                                        {km} km
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                {!fieldState.invalid && (
                                  <p className="mt-1.5 text-xs text-gray-500">
                                    {t("maximum_dis_between_customer_nearest_vendor")}
                                  </p>
                                )}
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                        <FormField
                          control={form.control}
                          name="autoAcceptTimeoutMinutes"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_auto_accept_timeout_minutes")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="m"
                                  description={t("automatically_accepts_order")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="autoDispatchLeadMinutes"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_auto_dispatch_lead_minutes")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="m"
                                  description={t("defines_how_many_minutes_before_estimated")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="pickupRadiusMeters"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_pickup_radius_meters")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="meters"
                                  description={t("defines_the_maximum_distance")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {/* <FormField
                          control={form.control}
                          name="preparationExtensionMinutes"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_preparation_extension_minutes")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="m"
                                  description={t("defines_the_number_of_extra_preparation")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        /> */}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="etaMinutesPerKm"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_eta_minutes_per_km")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="min/km"
                                  description={t("defines_how_many_minutes")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="etaBufferMinutes"
                          render={({ field, fieldState }) => (
                            <FormItem className="">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("order_eta_buffer_minutes")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="min"
                                  description={t("defines_how_many_extra_minutes")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="defaultPreparationTimeMinutes"
                          render={({ field, fieldState }) => {
                            // Fixed choices (2 Dec 2026). A value saved earlier that
                            // isn't one of them stays listed, so it isn't lost.
                            const options = [...PREP_TIME_OPTIONS];
                            if (field.value !== undefined && !options.includes(field.value)) {
                              options.push(field.value);
                              options.sort((a, b) => a - b);
                            }
                            return (
                              <FormItem className="">
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                  {t("order_default_preparation_time")}
                                </label>
                                <FormControl>
                                  <Select
                                    value={field.value?.toString() ?? ""}
                                    onValueChange={(value) => field.onChange(Number(value))}
                                  >
                                    <SelectTrigger
                                      data-testid="default-prep-time"
                                      className="w-full h-auto! rounded-xl border-gray-200 bg-gray-50 px-4 py-2.5 shadow-sm sm:text-sm"
                                    >
                                      <SelectValue placeholder={t("order_default_preparation_time_placeholder")} />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {options.map((minutes) => (
                                        <SelectItem key={minutes} value={minutes.toString()}>
                                          {minutes} min
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                {!fieldState.invalid && (
                                  <p className="mt-1.5 text-xs text-gray-500">
                                    {t("order_default_preparation_time_description")}
                                  </p>
                                )}
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                      </div>
                    </SettingsCard>
                  )}

                  {/* next to the other tabs */}
                  {activeTab === "small-order-fee" && <SmallOrderFeeSettings form={form} taxRates={taxRates} />}

                  {/* vendor ranks: minimum discount switch + POS rental (saves on its own) */}
                  {activeTab === "vendor-ranks-pos" && <VendorRanksPosSettings settings={settings} />}

                  {/* products */}
                  {activeTab === "products" && (
                    <SettingsCard
                      title={t("products") || "Products"}
                      description={
                        t("configure_default_product_settings_used") ||
                        "Configure default product settings used across the platform"
                      }
                      icon={Package}
                      delay={0}
                    >
                      <div className="space-y-4">
                        <FileUploadZone
                          inputRef={defaultProductImageRef}
                          onChange={(e) => handleUpload(e, "defaultImageUrl")}
                          isLoading={isUploading("defaultImageUrl")}
                          previewUrl={getImage("defaultImageUrl")}
                          onClear={() => {
                            clearImage("defaultImageUrl");
                            if (defaultProductImageRef.current) {
                              defaultProductImageRef.current.value = "";
                            }
                          }}
                          label={t("deligo_default_product_image") || "Default Product Image"}
                        />
                      </div>
                    </SettingsCard>
                  )}

                  {/* activity log retention */}
                  {activeTab === "activity-logs" && (
                    <SettingsCard
                      title={t("activity_log_retention")}
                      description={t("control_activity_logs_nd_customize")}
                      icon={Package}
                      delay={0}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="archiveAfterMonths"
                          render={({ field, fieldState }) => (
                            <FormItem className="col-span-2">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("archive_after_months")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="month/s"
                                  description={t("months_after_which_an_activityLogArchive")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="deleteAfterMonths"
                          render={({ field, fieldState }) => (
                            <FormItem className="col-span-2">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("permanently_delete_after_month")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="month/s"
                                  description={t("months_after_which_archived")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="batchSize"
                          render={({ field, fieldState }) => (
                            <FormItem className="col-span-2">
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("maximum_documents_per_batch")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  description={t("max_documents_the_retention_job")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </SettingsCard>
                  )}

                  {/* Cancellation & Automation */}
                  {activeTab === "cancellation" && (
                    <SettingsCard
                      title={t("cancellation_and_refunds")}
                      description={t("manage_time_limits_processing")}
                      icon={Clock}
                      delay={0}
                    >
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="cancelTimeLimitMinutes"
                          render={({ field, fieldState }) => (
                            <FormItem>
                              <FormControl>
                                <SettingsInput
                                  fieldState={fieldState}
                                  label={t("cancellation_time_limit")}
                                  type="number"
                                  value={field.value}
                                  onChange={(e) =>
                                    field.onChange(parseFloat(e.target.value))
                                  }
                                  suffix="min"
                                  description={t("time_widow_customers_cancel")}
                                  min={0}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </SettingsCard>
                  )}

                  {/* Ingredients Delivery Charges */}
                  {activeTab === "ingredients" && (
                    <SettingsCard
                      title={t("ingredients_delivery_charges")}
                      description={t(
                        "control_ingredients_delivery_charges_settings",
                      )}
                      icon={Gift}
                      delay={0}
                    >
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="deliveryChargeInsideLisbon"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deliveryChargeInsideLisbon")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="€"
                                    min={0}
                                    description={t("delivery_fee_for_ingredient_orders_inside_lisbon") || "Delivery fee for ingredient orders inside Lisbon"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="deliveryChargeInsideLisbonVatRate"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deliveryChargeInsideLisbonVatRate")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="%"
                                    min={0}
                                    description={t("vat_on_ingredient_delivery_inside_lisbon") || "VAT rate on ingredient delivery inside Lisbon"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="deliveryChargeOutsideLisbon"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deliveryChargeOutsideLisbon")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="€"
                                    min={0}
                                    description={t("delivery_fee_for_ingredient_orders_outside_lisbon") || "Delivery fee for ingredient orders outside Lisbon"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name="deliveryChargeOutsideLisbonVatRate"
                            render={({ field, fieldState }) => (
                              <FormItem>
                                <FormControl>
                                  <SettingsInput
                                    fieldState={fieldState}
                                    label={t("deliveryChargeOutsideLisbonVatRate")}
                                    type="number"
                                    value={field.value}
                                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                                    suffix="%"
                                    min={0}
                                    description={t("vat_on_ingredient_delivery_outside_lisbon") || "VAT rate on ingredient delivery outside Lisbon"}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    </SettingsCard>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </form>
      </Form>

      {/* after </Form> */}
      <SmallOrderFeeConfirmDialog
        open={confirmOpen}
        onOpenChange={(o) => {
          if (isSaving) return;
          setConfirmOpen(o);
          if (!o) setPendingData(null);
        }}
        values={pendingData ? smallFeeFromForm(pendingData) : null}
        isSaving={isSaving}
        onConfirm={handleConfirmSave}
      />
    </div>
  );
}