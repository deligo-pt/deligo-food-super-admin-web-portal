export type TMissingInvoice = {
  _id: string;
  orderId: string;
  createdAt: string;
  invoiceSync?: {
    isSynced?: boolean;
    state?: string;
    syncError?: string | null;
    syncedAt?: string | null;
  };
};

export type TMissingInvoices = { total: number; orders: TMissingInvoice[] };

export type TInvoiceBackfill = {
  dryRun: boolean;
  totalFound: number;
  skipped: number;
  processed: number;
  succeeded: number;
  failed: { orderId: string; error: string }[];
};

/**
 * Why a run had no usable answer. `noAnswer` means it is not known what
 * happened to the orders, so they must not be sent again.
 */
export type TBackfillStop = "busy" | "forbidden" | "refused" | "noAnswer";

export type TBackfillAnswer =
  | { result: TInvoiceBackfill; stop?: undefined; message?: undefined }
  | { result?: undefined; stop: TBackfillStop; message: string };
