import type {
  TBackfillAnswer,
  TBackfillStop,
} from "@/types/missing-invoice.type";

/** The most orders one run takes, oldest first. Also the API's limit. */
export const MAX_ORDERS = 50;

/** Small, so no single request runs long enough to be cut off. */
const GROUP_SIZE = 5;

export type TBackfillSummary = {
  succeeded: number;
  failed: { orderId: string; error: string }[];
  /** Sent, but not picked by the backend (e.g. already invoiced) */
  skipped: number;
  stop?: TBackfillStop;
  message?: string;
  /** Never offered again: an invoice may exist for these already */
  unsure: string[];
  /** Left over because the run stopped early */
  notSent: number;
};

export const isOutcomeUnknown = (error: string) =>
  error.startsWith("Outcome unknown");

/**
 * Creates the invoices group by group, one request at a time. Stops at the
 * first request without a usable answer, and never repeats a request.
 */
export async function runInvoiceBackfill({
  orderIds,
  send,
  onProgress,
  isCancelled,
}: {
  orderIds: string[];
  send: (orderIds: string[]) => Promise<TBackfillAnswer>;
  onProgress: (done: number) => void;
  isCancelled: () => boolean;
}): Promise<TBackfillSummary> {
  const summary: TBackfillSummary = {
    succeeded: 0,
    failed: [],
    skipped: 0,
    unsure: [],
    notSent: 0,
  };

  for (let start = 0; start < orderIds.length; start += GROUP_SIZE) {
    if (isCancelled()) {
      summary.notSent = orderIds.length - start;
      break;
    }

    const group = orderIds.slice(start, start + GROUP_SIZE);
    let answer: TBackfillAnswer;
    try {
      // Nothing comes back when the admin was signed out meanwhile
      answer = (await send(group)) ?? { stop: "noAnswer", message: "" };
    } catch {
      // The connection to our own server broke: the group may have been sent
      answer = { stop: "noAnswer", message: "" };
    }

    if (answer.stop) {
      const unsure = answer.stop === "noAnswer";
      summary.stop = answer.stop;
      summary.message = answer.message;
      if (unsure) summary.unsure.push(...group);
      summary.notSent = orderIds.length - start - (unsure ? group.length : 0);
      break;
    }

    const { succeeded, failed = [] } = answer.result;
    summary.succeeded += succeeded;
    summary.failed.push(...failed);
    summary.skipped += Math.max(0, group.length - succeeded - failed.length);
    summary.unsure.push(
      ...failed.filter((f) => isOutcomeUnknown(f.error)).map((f) => f.orderId),
    );
    onProgress(start + group.length);
  }

  return summary;
}
