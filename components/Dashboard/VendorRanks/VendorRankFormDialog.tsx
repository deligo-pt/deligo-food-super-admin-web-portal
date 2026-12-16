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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useTranslation } from "@/hooks/use-translation";
import {
  createVendorRankReq,
  updateVendorRankReq,
} from "@/services/dashboard/vendor-rank/vendor-rank.service";
import {
  TVendorRank,
  TVendorRankUpdatePayload,
} from "@/types/vendor-rank.type";
import {
  TVendorRankForm,
  vendorRankSchema,
} from "@/validations/vendor-rank/vendor-rank.validation";
import { getRankErrorMessage } from "@/utils/vendor-rank.error";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

interface IProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null = create */
  rank: TVendorRank | null;
}

const EMPTY: TVendorRankForm = {
  code: "",
  name: "",
  commissionRate: 0,
  commissionBasis: "BEFORE_VAT",
  minProductDiscount: 0,
  isActive: true,
};

const toForm = (rank: TVendorRank | null): TVendorRankForm =>
  rank
    ? {
        code: rank.code,
        name: rank.name,
        commissionRate: rank.commissionRate,
        commissionBasis: rank.commissionBasis,
        minProductDiscount: rank.minProductDiscount,
        isActive: rank.isActive,
      }
    : EMPTY;

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs text-red-600">{message}</p> : null;

export default function VendorRankFormDialog({ open, onOpenChange, rank }: IProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const isEdit = !!rank;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TVendorRankForm>({
    resolver: zodResolver(vendorRankSchema),
    defaultValues: toForm(rank),
  });

  useEffect(() => {
    if (open) reset(toForm(rank));
  }, [open, rank, reset]);

  const [commissionRate, commissionBasis, minProductDiscount] = useWatch({
    control,
    name: ["commissionRate", "commissionBasis", "minProductDiscount"],
  });
  const termsChanged =
    isEdit &&
    (commissionRate !== rank.commissionRate ||
      commissionBasis !== rank.commissionBasis ||
      minProductDiscount !== rank.minProductDiscount);

  const onSubmit = async (values: TVendorRankForm) => {
    const toastId = toast.loading(t("loading"));

    if (!isEdit) {
      const result = await createVendorRankReq({
        ...values,
        code: values.code.toUpperCase(),
      });
      if (result?.success) {
        toast.success(t("rank_created"), { id: toastId });
        onOpenChange(false);
        router.refresh();
        return;
      }
      toast.error(getRankErrorMessage(result, t, t("something_went_wrong")), {
        id: toastId,
      });
      return;
    }

    // Send only what changed; the API wants at least one field and never `code`.
    const changes: TVendorRankUpdatePayload = {};
    if (values.name !== rank.name) changes.name = values.name;
    if (values.commissionRate !== rank.commissionRate)
      changes.commissionRate = values.commissionRate;
    if (values.commissionBasis !== rank.commissionBasis)
      changes.commissionBasis = values.commissionBasis;
    if (values.minProductDiscount !== rank.minProductDiscount)
      changes.minProductDiscount = values.minProductDiscount;
    if (values.isActive !== rank.isActive) changes.isActive = values.isActive;

    if (Object.keys(changes).length === 0) {
      toast.dismiss(toastId);
      onOpenChange(false);
      return;
    }

    const result = await updateVendorRankReq(rank._id, changes);
    if (result?.success) {
      const reissued = result.data?.reissue?.vendorCount;
      toast.success(
        reissued
          ? t("rank_reissued").replace("{count}", String(reissued))
          : t("rank_updated"),
        { id: toastId },
      );
      onOpenChange(false);
      router.refresh();
      return;
    }
    toast.error(getRankErrorMessage(result, t, t("something_went_wrong")), {
      id: toastId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? `${t("edit_rank")} - ${rank.code}` : t("create_rank")}
            </DialogTitle>
            <DialogDescription>{t("vendor_ranks_subtitle")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-1.5">
              <Label htmlFor="rank-code">{t("rank_code")}</Label>
              <Input
                id="rank-code"
                maxLength={10}
                disabled={isEdit}
                className="font-mono uppercase"
                {...register("code", {
                  setValueAs: (v: string) => v.toUpperCase(),
                })}
              />
              {!isEdit && (
                <p className="text-xs text-gray-500">{t("rank_code_hint")}</p>
              )}
              <FieldError message={errors.code?.message} />
            </div>

            <div className="grid content-start gap-1.5">
              <Label htmlFor="rank-name">{t("rank_name")}</Label>
              <Input id="rank-name" maxLength={100} {...register("name")} />
              <FieldError message={errors.name?.message} />
            </div>

            <div className="grid content-start gap-1.5">
              <Label htmlFor="rank-commission">{t("commission_rate_percent")}</Label>
              <Input
                id="rank-commission"
                type="number"
                min={0}
                max={75}
                step="0.01"
                {...register("commissionRate", { valueAsNumber: true })}
              />
              <FieldError message={errors.commissionRate?.message} />
            </div>

            <div className="grid content-start gap-1.5">
              <Label>{t("commission_basis")}</Label>
              <Controller
                control={control}
                name="commissionBasis"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="BEFORE_VAT">{t("before_vat")}</SelectItem>
                      <SelectItem value="AFTER_VAT">{t("after_vat")}</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="grid content-start gap-1.5">
              <Label htmlFor="rank-min-discount">
                {t("min_product_discount_percent")}
              </Label>
              <Input
                id="rank-min-discount"
                type="number"
                min={0}
                max={100}
                step="0.01"
                {...register("minProductDiscount", { valueAsNumber: true })}
              />
              <FieldError message={errors.minProductDiscount?.message} />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 sm:mt-6">
              <Label htmlFor="rank-active">{t("active")}</Label>
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch
                    id="rank-active"
                    className="data-[state=checked]:bg-[#DC3173]"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
            </div>
          </div>

          {termsChanged && (
            <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{t("rank_terms_change_warning")}</p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#DC3173] hover:bg-[#DC3173]/90"
            >
              {isEdit ? t("save_changes") : t("create_rank")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
