/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import AllFilters from "@/components/Filtering/AllFilters";
import PaginationComponent from "@/components/Filtering/PaginationComponent";
import SingleTicketCard from "@/components/SupportTickets/SingleTicketCard";
import SupportChatSheet from "@/components/SupportTickets/SupportChatSheet";
import TicketSenderTabs from "@/components/SupportTickets/TicketSenderTabs";
import { Button } from "@/components/ui/button";
import TitleHeader from "@/components/TitleHeader/TitleHeader";
import { useAdminChatSocket } from "@/hooks/use-chat-socket";
import { useTranslation } from "@/hooks/use-translation";
import { FilterOption, TMeta } from "@/types";
import { TConversationStatus } from "@/types/chat.type";
import { TSupportTicket, TTicketStatus } from "@/types/support.type";
import { getCookie } from "@/utils/cookies";
import { getSortOptions, SortOptionKey } from "@/utils/sortOptions";
import { AnimatePresence } from "framer-motion";
import { MessageSquareIcon, RotateCw, TriangleAlertIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";

const STATUS: Record<TConversationStatus, string> = {
  OPEN: "bg-yellow-100 text-yellow-800",
  IN_PROGRESS: "bg-pink-100 text-pink-700",
  CLOSED: "bg-gray-200 text-gray-700",
};

interface IProps {
  ticketData: { data: TSupportTicket[]; meta?: TMeta; failed?: boolean };
  /** Set when the address asked for a page or size that does not exist. */
  correctedAddress?: string;
}
const sortFields = ["newest", "oldest"] as SortOptionKey[];

export default function SupportTickets({
  ticketData,
  correctedAddress,
}: IProps) {
  const { t, lang } = useTranslation();
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const [isRetrying, startRetry] = useTransition();
  const sortOptions = getSortOptions(t, sortFields);
  // Kept between renders: a new message must not reset a choice being made in
  // the open filter box. Every choice goes back to page 1.
  const filterOptions = useMemo<FilterOption[]>(() => {
    const items = (values: string[], prefix: string) =>
      values.map((value) => ({
        value,
        label: t(`${prefix}_${value.toLowerCase()}`),
        clearKeys: ["page"],
      }));
    return [
      {
        key: "status",
        label: "status",
        placeholder: t("ticket_any_status"),
        type: "select",
        items: items(["OPEN", "IN_PROGRESS", "CLOSED"], "ticket_status"),
      },
      {
        key: "category",
        label: "ticket_topic",
        placeholder: t("ticket_any_topic"),
        type: "select",
        items: items(
          ["ORDER_ISSUE", "PAYMENT", "IVA_INVOICE", "TECHNICAL", "GENERAL"],
          "ticket_topic",
        ),
      },
    ];
    // `t` is new on every render; the texts only change with the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const [ticket, setTicket] = useState<TSupportTicket | null>(null);
  const [tickets, setTickets] = useState<TSupportTicket[]>(
    ticketData?.data || [],
  );

  // Another page, page size, search or a refresh brings new `ticketData` to this
  // same mounted screen, so the list has to follow it.
  const [shownData, setShownData] = useState(ticketData);
  if (shownData !== ticketData) {
    setShownData(ticketData);
    setTickets(ticketData?.data || []);
  }

  // Next keeps `useSearchParams` (the pagination) in step with replaceState,
  // without asking the server again.
  useEffect(() => {
    if (correctedAddress) {
      window.history.replaceState(null, "", correctedAddress);
    }
  }, [correctedAddress, ticketData]);

  const accessToken = getCookie("accessToken");

  const updateTicketStatus = (ticketId: string, status: TTicketStatus) => {
    setTickets((prev) =>
      prev.map((c) => (c.ticketId === ticketId ? { ...c, status } : c)),
    );

    if (ticket?.ticketId) {
      setTicket((prev) => {
        if (prev?.ticketId === ticketId) {
          return { ...prev, status };
        }
        return prev;
      });
    }
  };

  // A new message can move a ticket to another page, so the current page is
  // asked for again. The admin layout mounts this screen twice (phone and
  // desktop); only the visible one asks, once per burst of messages.
  const handleIncomingMessage = () => {
    if (!rootRef.current?.offsetParent) return;

    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => router.refresh(), 500);
  };

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    };
  }, []);

  useAdminChatSocket({
    token: accessToken as string,
    onMessage: handleIncomingMessage,
    onError: (msg) => console.log(msg),
  });

  return (
    <div ref={rootRef} className="min-h-screen bg-gray-50">
      {/* Header */}
      <TitleHeader
        title={t("support_tickets")}
        subtitle={t("manage_and_respond_support_requests")}
      />

      <TicketSenderTabs />
      <AllFilters sortOptions={sortOptions} filterOptions={filterOptions} />

      {/* Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {tickets?.map((ticket, i) => (
          <SingleTicketCard
            key={ticket._id}
            ticket={ticket}
            index={i}
            onClick={(ticket) => setTicket(ticket)}
          />
        ))}
        {ticketData?.failed && (
          <div role="alert" className="col-span-full py-12 text-center">
            <div className="inline-flex p-4 bg-white rounded-full text-[#DC3173] mb-3 shadow-sm">
              <TriangleAlertIcon size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900">
              {t("something_went_wrong")}
            </h3>
            <p className="text-gray-500 mb-4">
              {t("support_tickets_load_failed")}
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={isRetrying}
              onClick={() => startRetry(() => router.refresh())}
              className="gap-2 border-[#DC3173] text-[#DC3173] hover:bg-[#DC3173]/5 hover:text-[#DC3173]"
            >
              <RotateCw
                className={`h-4 w-4 ${isRetrying ? "animate-spin" : ""}`}
              />
              {t("retry")}
            </Button>
          </div>
        )}
        {!ticketData?.failed && tickets.length === 0 && (
          <div className="col-span-full py-12 text-center">
            <div className="inline-flex p-4 bg-white rounded-full text-gray-300 mb-3 shadow-sm">
              <MessageSquareIcon size={32} />
            </div>
            <h3 className="text-lg font-medium text-gray-900">
              {t("no_tickets_found")}
            </h3>
            <p className="text-gray-500">
              {t("try_adjusting_your_search_or_filters")}
            </p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {ticket && (
          <SupportChatSheet
            ticket={ticket}
            closeChatSheet={() => setTicket(null)}
            updateStatus={updateTicketStatus}
          />
        )}
      </AnimatePresence>

      {/* Pagination */}
      {!!ticketData?.meta?.totalPage && (
        <div className="my-4">
          <PaginationComponent
            totalPages={ticketData?.meta?.totalPage as number}
          />
        </div>
      )}
    </div>
  );
}
