// app/api/payout-invoice/[payoutId]/route.ts
//
// "Download invoice" on the payout details page. The invoice PDF lives on the
// storage server, which sends no CORS headers, so the browser can't save it
// under a file name by itself (the `download` attribute is ignored across
// origins). This handler reads the payout with the admin's own session, then
// streams its invoiceUrl back as an attachment.
import { NextRequest, NextResponse } from "next/server";
import { getSinglePayoutReq } from "@/services/dashboard/payout/payout.service";
import { TPayout } from "@/types/payout.type";

/** Only our own storage hosts, so the handler can't be used to fetch anything else. */
const isStorageUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && /(^|\.)deligo\.pt$/.test(url.hostname);
  } catch {
    return false;
  }
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ payoutId: string }> },
) {
  const { payoutId } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(payoutId)) {
    return NextResponse.json({ message: "Invalid payout id" }, { status: 400 });
  }

  const payout = (await getSinglePayoutReq(payoutId)) as Partial<TPayout>;
  const invoiceUrl = payout?.invoiceUrl;
  if (!invoiceUrl || !isStorageUrl(invoiceUrl)) {
    return NextResponse.json({ message: "Invoice not found" }, { status: 404 });
  }

  const file = await fetch(invoiceUrl, { cache: "no-store" }).catch(() => null);
  if (!file?.ok || !file.body) {
    return NextResponse.json({ message: "Invoice unavailable" }, { status: 502 });
  }

  return new NextResponse(file.body, {
    headers: {
      "Content-Type": file.headers.get("content-type") || "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${payout.payoutId ?? payoutId}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
