// app/api/payout-invoice/[payoutId]/route.ts
//
// The payout's invoice as a PDF. It is made here from the payout, in the same
// design as the backend's own file (`invoiceUrl`), because that file's
// "Subtotal after fees" also takes the tax off (see payoutInvoicePdf.ts).
// `?view=1` opens it in the browser instead of downloading it;
// `?lang=pt` gives it in Portuguese.
import { NextRequest, NextResponse } from "next/server";
import { getSinglePayoutReq } from "@/services/dashboard/payout/payout.service";
import { TPayout } from "@/types/payout.type";
import { generatePayoutInvoicePdf } from "@/utils/pdf/payoutInvoicePdf";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ payoutId: string }> },
) {
  const { payoutId } = await params;
  if (!/^[A-Za-z0-9-]{1,40}$/.test(payoutId)) {
    return NextResponse.json({ message: "Invalid payout id" }, { status: 400 });
  }

  // Read with the admin's own session. No invoice until the payout is settled.
  const payout = (await getSinglePayoutReq(payoutId)) as Partial<TPayout>;
  if (!payout?.payoutId || !payout.invoiceUrl) {
    return NextResponse.json({ message: "Invoice not found" }, { status: 404 });
  }

  const disposition = req.nextUrl.searchParams.has("view") ? "inline" : "attachment";
  const lang = req.nextUrl.searchParams.get("lang") === "pt" ? "pt" : "en";
  return new NextResponse(generatePayoutInvoicePdf(payout, lang).output("arraybuffer"), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="invoice-${payoutId}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
