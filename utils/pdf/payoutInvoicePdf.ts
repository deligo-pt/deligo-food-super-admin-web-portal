import type { TPayout } from "@/types/payout.type";
import { payoutBreakdown } from "@/utils/payoutNet";
import { jsPDF } from "jspdf";

// The payout invoice, drawn to match the PDF the backend creates on settlement
// (same page, boxes, colours and text positions, all in points), but with the
// right subtotal: the backend also takes the tax off, although it is already
// inside the gross sales and is paid out to the vendor.

type InvoicePayout = Partial<TPayout>;
export type InvoiceLang = "en" | "pt";

/** The backend's invoice is English only; these are its texts in Portuguese. */
const PT: Record<string, string> = {
  "Payout Statement": "Extrato de Pagamento",
  "Invoice ": "Fatura ",
  "PAYOUT DETAILS": "DETALHES DO PAGAMENTO",
  BENEFICIARY: "BENEFICIÁRIO",
  "Invoice: ": "Fatura: ",
  "Payment Date: ": "Data de Pagamento: ",
  "Bank Reference: ": "Referência Bancária: ",
  "Role: ": "Função: ",
  "Account Holder: ": "Titular da Conta: ",
  Vendor: "Vendedor",
  DeliveryPartner: "Parceiro de Entrega",
  FleetManager: "Gestor de Frota",
  "ORDER ID": "ID ENCOMENDA",
  "ORDER DATE": "DATA",
  "GROSS SALES": "VENDAS BRUTAS",
  "PLATFORM FEE (-)": "TAXA PLATAF. (-)",
  "TAX (INCL.)": "IVA (INCL.)",
  "SDR REIMB. (+)": "REEMB. SDR (+)",
  "NET PAYOUT": "VALOR LÍQUIDO",
  "Subtotal after fees": "Subtotal após taxas",
  "Total SDR Reimbursement (+)": "Reembolso Total SDR (+)",
  "Bank Transferred": "Valor Transferido",
  "Note: the itemized rows do not sum to the transferred amount for this legacy payout. The transferred amount above is authoritative.":
    "Nota: a soma das linhas não corresponde ao valor transferido neste pagamento antigo. Prevalece o valor transferido acima.",
};

const PINK = "#dc3173";
const DARK_PINK = "#9d174d";
const LINE = "#fbcfe8";
const SOFT = "#fdf2f6";
const INK = "#1f2937";
const GREY = "#6b7280";
/** The table's outer edge is almost invisible in the backend's PDF. */
const FAINT = "#fef3f9";

const PAGE_WIDTH = 595.92;
const PAGE_HEIGHT = 841.92;
const LEFT = 24;
const RIGHT = 572.25;
const HAIR = 0.75;
const HEAD_HEIGHT = 22.5;
const ROW_HEIGHT = 21;
const WRAPPED_ROW_HEIGHT = 30.75;
const TOTALS_HEIGHT = 94.5;
/** A longer order number breaks after "ORD-". */
const ORDER_ID_WIDTH = 75.1;

const cents = (value?: number) => Math.round((Number(value) || 0) * 100);
const day = (value?: Date | string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : "-";
};

export function generatePayoutInvoicePdf(payout: InvoicePayout, lang: InvoiceLang = "en"): jsPDF {
  const tr = (text: string) => (lang === "pt" ? (PT[text] ?? text) : text);
  const money = (value: number) => {
    const euros = (value / 100).toFixed(2);
    return `${lang === "pt" ? euros.replace(".", ",") : euros} €`;
  };
  const doc = new jsPDF({ unit: "pt", format: [PAGE_WIDTH, PAGE_HEIGHT], compress: true });
  const invoiceNo = `INV-${payout.payoutId ?? ""}`;
  doc.setProperties({ title: invoiceNo });

  const font = (size: number, color: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color);
  };
  // jsPDF measures with kerning but draws without it, so its getTextWidth is a bit short.
  const widthOf = (text: string) =>
    (doc.getCharWidthsArray(text, { doKerning: false }) as number[]).reduce((a, b) => a + b, 0) *
    doc.getFontSize();
  /**
   * A fixed text. `lastX`: where the English text's last letter starts in the
   * backend's PDF, which gives the letter spacing. `toRight`: a translation
   * ends where the English text ends, instead of starting where it starts.
   * Returns where the drawn text ends.
   */
  const label = (text: string, x: number, y: number, lastX: number, toRight = false) => {
    const charSpace = (lastX - x - widthOf(text.slice(0, -1))) / (text.length - 1);
    const shown = tr(text);
    const width = widthOf(shown) + charSpace * (shown.length - 1);
    const start = toRight && shown !== text ? lastX + widthOf(text.slice(-1)) - width : x;
    doc.text(shown, start, y, { charSpace });
    return start + width;
  };
  const right = (text: string, edge: number, y: number) =>
    doc.text(text, edge - widthOf(text), y);
  /** A value that could be too long for its box gets a smaller font. */
  const value = (text: string, x: number, y: number, edge: number) => {
    const size = doc.getFontSize();
    const width = widthOf(text);
    if (width > edge - x) doc.setFontSize((size * (edge - x)) / width);
    doc.text(text, x, y);
    doc.setFontSize(size);
  };
  const fill = (color: string, x1: number, y1: number, x2: number, y2: number) => {
    doc.setFillColor(color);
    doc.rect(x1, y1, x2 - x1, y2 - y1, "F");
  };
  const clipped = (path: () => void, draw: () => void) => {
    doc.saveGraphicsState();
    path();
    doc.clip();
    doc.discardPath();
    draw();
    doc.restoreGraphicsState();
  };

  // ---- Top bar: a gradient from #dc3173 to #be185d ----
  const steps = 60;
  for (let i = 0; i < steps; i++) {
    const mix = (from: number, to: number) => Math.round(from + ((to - from) * i) / (steps - 1));
    doc.setFillColor(mix(0xdc, 0xbe), mix(0x31, 0x18), mix(0x73, 0x5d));
    const x = (PAGE_WIDTH * i) / steps;
    doc.rect(x, 0, PAGE_WIDTH - x, 4.5, "F");
  }

  // ---- Heading ----
  const paymentDate = day(payout.paymentDate);
  const bankReference = payout.bankReferenceId || "-";
  font(18, PINK, true);
  label("DeliGo", LEFT, 39.75, 75.02);
  font(8.25, DARK_PINK);
  label("Payout Statement", LEFT, 53.25, 85.57);
  font(10.5, DARK_PINK, true);
  right(invoiceNo, RIGHT, 34.5);
  const invoiceNoWidth = widthOf(invoiceNo);
  font(9, GREY);
  right(tr("Invoice "), RIGHT - invoiceNoWidth, 34.5);
  right(`${tr("Payment Date: ")}${paymentDate}`, RIGHT, 51);
  right(`${tr("Bank Reference: ")}${bankReference}`, RIGHT, 66);

  // ---- The two boxes ----
  doc.setLineWidth(HAIR);
  for (const [x1, x2] of [
    [24.37, 292.12],
    [304.87, 571.87],
  ]) {
    doc.setDrawColor(LINE);
    doc.setFillColor("#ffffff");
    doc.roundedRect(x1, 89.63, x2 - x1, 107.25, 5.63, 5.63, "FD");
  }
  fill(LINE, 36.75, 113.25, 279.75, 114);
  fill(LINE, 317.25, 113.25, 559.5, 114);
  font(8.25, DARK_PINK, true);
  label("PAYOUT DETAILS", 36.75, 106.5, 109.57);
  label("BENEFICIARY", 316.87, 106.5, 372.35);

  const user = payout.userId;
  const bank = payout.bankDetails ?? user?.bankDetails;
  const name = `${user?.name?.firstName ?? ""} ${user?.name?.lastName ?? ""}`.trim() || "-";
  // [label, where its last letter (the space) starts, value, where it starts, baseline]
  const details: [string, number, number, string, number, number, number][] = [
    ["Invoice: ", 36.75, 66.95, invoiceNo, 69.21, 131.25, 279.75],
    ["Payment Date: ", 36.75, 94.29, paymentDate, 96.54, 147, 279.75],
    ["Bank Reference: ", 36.75, 102.04, bankReference, 104.3, 163.5, 279.75],
    ["Role: ", 36.75, 56.91, tr(payout.userModel ?? "-"), 59.17, 179.25, 279.75],
    ["Account Holder: ", 316.87, 379.51, bank?.accountHolderName || "-", 381.76, 150, 559.5],
    ["NIF: ", 316.87, 333.59, user?.NIF || "-", 335.85, 165.75, 559.5],
    ["IBAN: ", 316.87, 340.17, bank?.iban || "-", 342.42, 182.25, 559.5],
  ];
  for (const [text, x, lastX, content, contentX, y, edge] of details) {
    font(9, GREY);
    const end = label(text, x, y, lastX);
    font(9, INK, true);
    value(content, lang === "pt" ? end : contentX, y, edge);
  }
  font(10.5, INK, true);
  value(name, 316.87, 132.75, 559.5);

  // ---- Orders table ----
  const tableHead = (top: number) => {
    // Rounded at the top only.
    clipped(
      () => doc.rect(LEFT, top, RIGHT - LEFT, HEAD_HEIGHT, null),
      () => {
        doc.setFillColor(SOFT);
        doc.roundedRect(LEFT + 0.25, top + 0.3, RIGHT - LEFT - 0.5, HEAD_HEIGHT + 12, 6, 6, "F");
      },
    );
    fill(LINE, LEFT, top + 21.75, RIGHT, top + 22.5);
    const y = top + 13.5;
    font(7.5, DARK_PINK, true);
    label("ORDER ID", 30.75, y, 64.37);
    label("ORDER DATE", 117.97, y, 165.36);
    label("GROSS SALES", 190.58, y, 242.12, true);
    label("PLATFORM FEE (-)", 260.79, y, 331.01, true);
    // The backend says "TAX (-)", but the tax isn't taken off.
    label("TAX (INCL.)", 341.2, y, 382.2, true);
    label("SDR REIMB. (+)", 407.19, y, 464.5, true);
    label("NET PAYOUT", 513.59, y, 560.36, true);
    return top + HEAD_HEIGHT;
  };

  const orders = payout.includedOrders ?? [];
  let y = tableHead(215.25);
  orders.forEach((order, index) => {
    font(8.25, INK);
    const id = order.orderId ?? "-";
    const dash = id.indexOf("-") + 1;
    const wraps = dash > 0 && dash < id.length && widthOf(id) > ORDER_ID_WIDTH;
    const height = wraps ? WRAPPED_ROW_HEIGHT : ROW_HEIGHT;
    if (y + height > PAGE_HEIGHT - LEFT) {
      doc.addPage();
      y = tableHead(LEFT);
      font(8.25, INK);
    }
    const last = index === orders.length - 1;
    const sdr = cents(order.sdrReimbursement);
    const line = y + height - HAIR;
    if (sdr > 0) fill("#ecfdf5", 391.5, y, 473.25, line);
    fill(FAINT, LEFT + 0.3, y, LEFT + 0.6, line);
    fill(FAINT, RIGHT - 0.6, y, RIGHT - 0.3, line);
    if (last) fill(FAINT, LEFT + 6, line, RIGHT - 6, line + 0.3);
    else fill(LINE, LEFT, line, RIGHT, line + HAIR);

    const base = y + (wraps ? 17.25 : 12.75);
    if (wraps) {
      doc.text(id.slice(0, dash), 30.75, y + 12.75);
      doc.text(id.slice(dash), 30.75, y + 22.5);
    } else {
      doc.text(id, 30.75, base);
    }
    doc.text(day(order.orderCreatedAt), 117.97, base);
    right(money(cents(order.grossEarnings)), 247.5, base);
    right(money(cents(order.platformDeduction)), 324.13, base);
    right(money(cents(order.taxAmount)), 384.36, base);
    if (sdr > 0) font(8.25, "#047857", true);
    right(money(sdr), 466.5, base);
    font(8.25, INK, true);
    right(money(cents(order.netPayout)), 564.8, base);
    y += height;
  });

  // ---- Totals ----
  const totals = payoutBreakdown(payout);
  let top = y + 18;
  if (top + TOTALS_HEIGHT + (totals.matches ? 0 : 33.75) > PAGE_HEIGHT - LEFT) {
    doc.addPage();
    top = LEFT;
  }
  const boxLeft = 317.25;
  const boxWidth = RIGHT - boxLeft;
  doc.setFillColor(LINE);
  doc.roundedRect(boxLeft, top, boxWidth, TOTALS_HEIGHT, 6, 6, "F");
  clipped(
    () => doc.rect(boxLeft, top, boxWidth, 4, null),
    () => {
      doc.setFillColor(PINK);
      doc.roundedRect(boxLeft, top, boxWidth, TOTALS_HEIGHT, 6, 6, "F");
    },
  );
  doc.setFillColor(SOFT);
  doc.roundedRect(boxLeft + HAIR, top + 2.25, boxWidth - 1.5, TOTALS_HEIGHT - 3, 5.25, 4.5, "F");
  fill(LINE, 331.5, top + 53.25, 558, top + 54);
  font(9, INK);
  label("Subtotal after fees", 331.5, top + 24.75, 398.35);
  right(money(totals.subtotal), 557.1, top + 24.75);
  label("Total SDR Reimbursement (+)", 331.5, top + 42.75, 447.02);
  font(9, INK, true);
  right(money(totals.sdr), 557.25, top + 42.75);
  font(15, PINK, true);
  label("Bank Transferred", 331.5, top + 75.75, 448.33);
  right(money(totals.total), 556.75, top + 75.75);

  if (!totals.matches) {
    const noteTop = top + TOTALS_HEIGHT + 10.87;
    doc.setDrawColor(LINE);
    doc.setFillColor(SOFT);
    doc.roundedRect(24.37, noteTop, 547.5, 22.5, 4.13, 4.13, "FD");
    font(8.25, DARK_PINK);
    label(
      "Note: the itemized rows do not sum to the transferred amount for this legacy payout. The transferred amount above is authoritative.",
      33.75,
      noteTop + 13.88,
      495.32,
    );
  }
  return doc;
}
