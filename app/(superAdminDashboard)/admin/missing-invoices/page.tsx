import MissingInvoices from "@/components/Dashboard/Orders/MissingInvoices/MissingInvoices";
import MissingInvoicesError from "@/components/Dashboard/Orders/MissingInvoices/MissingInvoicesError";
import { getMissingInvoicesReq } from "@/services/dashboard/missing-invoices/missing-invoices.service";

// Seconds. Creating a group of 5 invoices can take about 45.
export const maxDuration = 60;

export default async function MissingInvoicesPage() {
  const { data, forbidden, message } = await getMissingInvoicesReq();

  if (!data)
    return <MissingInvoicesError forbidden={forbidden} message={message} />;

  return <MissingInvoices invoices={data} />;
}
