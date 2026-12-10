import { TPayout } from "@/types/payout.type";
import { formatPrice } from "@/utils/formatPrice";
import { format } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type T = (key: string) => string;

const PINK: [number, number, number] = [220, 49, 115];
// The PDF's built-in font has no "−" and mis-measures "€" (it overflows), so
// table cells are plain numbers under "(EUR)" headers, totals say "EUR", and
// minus is a plain hyphen.
const num = (value: number) => formatPrice(Number(value) || 0);
const eur = (value: number) => `${num(value)} EUR`;
const day = (value?: Date | string) => (value ? format(new Date(value), "yyyy-MM-dd") : "—");
/** Adds money in cents, so 0.1 + 0.2 stays 0.30. */
const total = (values: number[]) =>
  values.reduce((sum, v) => sum + Math.round((Number(v) || 0) * 100), 0) / 100;

/** The shop, business or person the payout went to. */
export const payoutRecipientName = (payout: TPayout) => {
  const u = payout.userId;
  const person = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(" ");
  return u?.shopName || u?.businessName || person || u?.userId || "—";
};

/**
 * Payout invoice built from GET /payouts/:id, replacing the backend's PDF
 * (its "Subtotal after fees" takes the VAT off although the orders' net
 * doesn't, and its "Bank Transferred" can leave out the SDR).
 *
 * Every row is the backend's numbers as sent. The totals only add up those
 * rows; "Bank transferred" is the backend's `amount`. VAT is shown as
 * included in the gross, not deducted, matching the backend's `netPayout`
 * (gross − platform fee + SDR). Newer payouts book the SDR on the payout
 * (`sdrAmount`), shown as its own line. If `amount` differs from the orders'
 * net (+ payout SDR) the PDF says so instead of hiding it.
 */
export const generatePayoutInvoicePDF = (payout: TPayout, t: T) => {
  const doc = new jsPDF("p", "mm", "a4");
  const pageWidth = doc.internal.pageSize.getWidth();
  const right = pageWidth - 15;
  const marginX = 15;
  const orders = payout.includedOrders ?? [];

  // ── Header: DeliGo (left), invoice facts (right) ────────────────────────
  const top = 15;
  doc.addImage("/deligoLogo.png", "PNG", marginX, top, 18, 18);
  const textX = marginX + 24;
  let y = top + 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("PIXELMIRACLE, LDA", textX, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  for (const line of [
    "Avenida do Brasil, nº 43, 6º D",
    "1700-062 Lisboa, Portugal",
    "NIF: 518758176",
    "Email: contact@deligo.pt",
  ]) {
    y += line.startsWith("Avenida") ? 5 : 4;
    doc.text(line, textX, y);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...PINK);
  doc.text(t("payout_invoice").toUpperCase(), right, top + 6, { align: "right" });
  doc.setTextColor(0);
  doc.setFontSize(9);
  const facts: [string, string][] = [
    [t("invoice_number"), payout.payoutId],
    [t("invoice_issued"), day(new Date())],
    [t("invoice_period"), `${day(payout.startDate)} - ${day(payout.endDate)}`],
    [t("payment_date"), day(payout.paymentDate)],
  ];
  let fy = top + 13;
  for (const [label, value] of facts) {
    doc.setFont("helvetica", "bold");
    const valueWidth = doc.getTextWidth(value);
    doc.text(value, right, fy, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text(`${label}: `, right - valueWidth - 1, fy, { align: "right" });
    fy += 5;
  }

  const dividerY = Math.max(y, fy) + 5;
  doc.setDrawColor(...PINK);
  doc.line(marginX, dividerY, right, dividerY);

  // ── Paid to ─────────────────────────────────────────────────────────────
  y = dividerY + 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(t("invoice_paid_to").toUpperCase(), marginX, y);
  doc.setTextColor(0);
  y += 6;
  doc.setFontSize(12);
  doc.text(payoutRecipientName(payout), marginX, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const bank = payout.bankDetails?.iban ? payout.bankDetails : payout.userId?.bankDetails;
  const person = [payout.userId?.name?.firstName, payout.userId?.name?.lastName]
    .filter(Boolean)
    .join(" ");
  const lines = [
    person && person !== payoutRecipientName(payout) ? person : "",
    payout.userId?.NIF ? `NIF: ${payout.userId.NIF}` : "",
    bank?.iban ? `IBAN: ${bank.iban}` : "",
    bank?.bankName ? `${t("bank_name")}: ${bank.bankName}` : "",
    payout.bankReferenceId ? `${t("bank_reference_id")}: ${payout.bankReferenceId}` : "",
  ].filter(Boolean);
  for (const line of lines) {
    y += 5;
    doc.text(line, marginX, y);
  }

  // ── Orders: the backend's numbers, as sent ──────────────────────────────
  autoTable(doc, {
    startY: y + 8,
    head: [
      [
        t("order_id"),
        t("invoice_order_date"),
        `${t("gross")} (EUR)`,
        `${t("platform_fee")} (-)`,
        `${t("invoice_vat_included")}`,
        `${t("sdr_reimb")} (+)`,
        `${t("net_payout")} (EUR)`,
      ],
    ],
    body: orders.map((o) => [
      o.orderId,
      day(o.orderCreatedAt),
      num(o.grossEarnings),
      num(o.platformDeduction),
      num(o.taxAmount),
      num(o.sdrReimbursement ?? 0),
      num(o.netPayout),
    ]),
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: PINK, textColor: [255, 255, 255], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 245, 247] },
    columnStyles: {
      0: { cellWidth: 34 },
      1: { cellWidth: 22 },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right", textColor: [110, 110, 110] },
      5: { halign: "right" },
      6: { halign: "right", fontStyle: "bold" },
    },
    margin: { left: marginX, right: marginX },
  });

  // ── Totals ──────────────────────────────────────────────────────────────
  const gross = total(orders.map((o) => o.grossEarnings));
  const fees = total(orders.map((o) => o.platformDeduction));
  const vat = total(orders.map((o) => o.taxAmount));
  const sdr = total(orders.map((o) => o.sdrReimbursement ?? 0));
  const net = total(orders.map((o) => o.netPayout));
  // Newer payouts carry the SDR on the payout, not on the orders.
  const payoutSdr = Number(payout.sdrAmount) || 0;
  const due = total([net, payoutSdr]);
  const paid = Number(payout.amount) || 0;

  type Row = [string, string, ("muted" | "bold")?];
  const rows: Row[] = [
    [t("invoice_total_gross"), eur(gross)],
    [`${t("platform_fee")} (-)`, `-${eur(fees)}`],
    [`${t("sdr_reimb")} (+)`, `+${eur(sdr)}`],
    [t("invoice_total_net"), eur(net), "bold"],
    ...(payoutSdr ? ([[t("invoice_payout_sdr"), `+${eur(payoutSdr)}`]] as Row[]) : []),
    [t("invoice_vat_note"), eur(vat), "muted"],
  ];

  let ty = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  if (ty > 240) {
    doc.addPage();
    ty = 20;
  }
  const boxX = pageWidth / 2;
  doc.setFontSize(9);
  for (const [label, value, style] of rows) {
    doc.setFont("helvetica", style === "bold" ? "bold" : "normal");
    doc.setTextColor(style === "muted" ? 120 : 0);
    doc.text(label, boxX, ty);
    doc.text(value, right, ty, { align: "right" });
    ty += 6;
  }
  doc.setTextColor(0);
  doc.setDrawColor(...PINK);
  doc.line(boxX, ty - 2, right, ty - 2);
  ty += 6;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...PINK);
  doc.text(t("invoice_bank_transferred"), boxX, ty);
  doc.text(eur(paid), right, ty, { align: "right" });
  doc.setTextColor(0);

  if (Math.round(paid * 100) !== Math.round(due * 100)) {
    ty += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(180, 83, 9);
    const note = doc.splitTextToSize(t("invoice_mismatch_note"), right - marginX);
    doc.text(note, marginX, ty);
    doc.setTextColor(0);
  }

  // ── Footer ──────────────────────────────────────────────────────────────
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`${payout.payoutId} · ${i} / ${pages}`, pageWidth / 2, 290, { align: "center" });
  }

  doc.save(`invoice-${payout.payoutId}.pdf`);
};
