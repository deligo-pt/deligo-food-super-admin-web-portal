"use server";

import { serverRequest } from "@/lib/serverFetch";
import { TResponse } from "@/types";
import {
  TBackfillAnswer,
  TInvoiceBackfill,
  TMissingInvoices,
} from "@/types/missing-invoice.type";
import { AxiosError } from "axios";
import { isRedirectError } from "next/dist/client/components/redirect-error";

/** `data` is null when the list couldn't be loaded, so it never looks empty. */
export const getMissingInvoicesReq = async (): Promise<{
  data: TMissingInvoices | null;
  forbidden: boolean;
  message: string;
}> => {
  try {
    const result = (await serverRequest.get(
      "/invoices/missing",
    )) as TResponse<TMissingInvoices>;
    const orders = result?.data?.orders;

    return {
      data: Array.isArray(orders)
        ? { total: result.data.total ?? orders.length, orders }
        : null,
      forbidden: false,
      message: result?.message || "",
    };
  } catch (error) {
    // A signed-out admin is sent to the login page by serverRequest
    if (isRedirectError(error)) throw error;

    const response = (error as AxiosError<{ message?: string }>)?.response;
    return {
      data: null,
      forbidden: response?.status === 403,
      message: response?.data?.message || "",
    };
  }
};

/**
 * 🔴 `dryRun: false` creates real tax invoices. Always passed by the caller and
 * always sent, never left to the backend's default. Never repeat a real call
 * that got no answer: the invoices may exist already.
 */
export const backfillInvoicesReq = async (
  orderIds: string[],
  dryRun: boolean,
): Promise<TBackfillAnswer> => {
  try {
    const result = (await serverRequest.post("/invoices/backfill", {
      data: { dryRun, orderIds, limit: orderIds.length, delayMs: 800 },
      // Below the page's `maxDuration`, so the admin always gets an answer
      timeout: 55_000,
    })) as TResponse<TInvoiceBackfill>;

    return result?.data
      ? { result: result.data }
      : { stop: "noAnswer", message: "" };
  } catch (error) {
    if (isRedirectError(error)) throw error;

    const response = (error as AxiosError<{ message?: string }>)?.response;
    const message = response?.data?.message || "";
    const status = response?.status ?? 0;

    if (status === 409) return { stop: "busy", message };
    if (status === 403) return { stop: "forbidden", message };
    // Refused before anything was sent. A 5xx can come halfway through a run.
    if (status >= 400 && status < 500) return { stop: "refused", message };
    return { stop: "noAnswer", message };
  }
};
