import SupportTickets from "@/components/SupportTickets/SupportTickets";
import { getAllTicketsReq } from "@/services/dashboard/support/support.service";

type TQueries = Record<string, string | undefined>;

interface IProps {
  searchParams: Promise<TQueries>;
}

const isPositiveInteger = (value: string) => /^[1-9]\d*$/.test(value);

const addressOf = (queries: TQueries) => {
  const params = new URLSearchParams();
  Object.entries(queries).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const query = params.toString();
  return `/admin/support-tickets${query ? `?${query}` : ""}`;
};

export default async function SupportTicketsPage({ searchParams }: IProps) {
  const asked = await searchParams;
  const queries = { ...asked };

  // `?page=abc` or `?limit=0`: open the list without the broken value.
  ["page", "limit"].forEach((key) => {
    if (queries[key] !== undefined && !isPositiveInteger(queries[key])) {
      delete queries[key];
    }
  });

  let ticketData = await getAllTicketsReq(queries);

  // A page past the end (an old link, or fewer tickets now): show the last one.
  const totalPage = ticketData.meta?.totalPage;
  if (totalPage && Number(queries.page || 1) > totalPage) {
    queries.page = String(totalPage);
    ticketData = await getAllTicketsReq(queries);
  }

  // The address is corrected in the browser: `redirect()` here, behind this
  // route's loading.tsx, makes React throw error #310 on a full page load.
  const isCorrected =
    asked.page !== queries.page || asked.limit !== queries.limit;

  return (
    <SupportTickets
      ticketData={ticketData}
      correctedAddress={isCorrected ? addressOf(queries) : undefined}
    />
  );
}
