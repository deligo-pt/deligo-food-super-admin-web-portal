"use client";

import { useTranslation } from "@/hooks/use-translation";
import { TUserModel } from "@/types/support.type";
import { useRouter, useSearchParams } from "next/navigation";
import { useOptimistic, useTransition } from "react";

/** Who opened the ticket; "" is everyone. The labels are translation keys. */
const SENDERS: { value: TUserModel | ""; label: string }[] = [
  { value: "", label: "all" },
  { value: "Customer", label: "customers" },
  { value: "Vendor", label: "vendors" },
  { value: "FleetManager", label: "fleet_managers" },
  { value: "DeliveryPartner", label: "riders" },
];

/** One tap to see only the customers' chats, the vendors', and so on. */
export default function TicketSenderTabs() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const current = searchParams.get("userModel") ?? "";
  // The tapped one lights up at once, before the server answers.
  const [shown, setShown] = useOptimistic(current);

  const select = (value: string) => {
    if (value === current) return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("page");
    if (value) params.set("userModel", value);
    else params.delete("userModel");

    startTransition(() => {
      setShown(value);
      router.push(`?${params.toString()}`, { scroll: false });
    });
  };

  return (
    // Scrolls sideways rather than pushing the page wider on a phone.
    <div className="mb-4 max-w-full overflow-x-auto no-scrollbar">
      <div
        role="group"
        aria-label={t("ticket_from")}
        aria-busy={isPending}
        className="inline-flex items-center gap-1 rounded-full border border-gray-100 bg-white p-1 shadow-sm"
      >
        {SENDERS.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={shown === value}
            onClick={() => select(value)}
            className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-colors sm:px-4 ${
              shown === value
                ? "bg-[#DC3173] text-white shadow-sm"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            {t(label)}
          </button>
        ))}
      </div>
    </div>
  );
}
