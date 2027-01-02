"use client";

import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/use-translation";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function WhatsAppAlertsError({ message }: { message: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div>
      <TitleHeader title={t("wa_title")} subtitle={t("wa_subtitle")} />
      <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <p className="font-semibold text-gray-900">{t("wa_load_failed")}</p>
        {message && <p className="mt-1 text-sm text-gray-500">{message}</p>}
        <Button
          className="mt-4 bg-[#DC3173] hover:bg-[#DC3173]/90"
          disabled={isPending}
          onClick={() => startTransition(() => router.refresh())}
        >
          {t("retry")}
        </Button>
      </div>
    </div>
  );
}
