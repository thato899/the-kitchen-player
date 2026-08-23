import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { Booking, Payment } from "@/lib/supabase/types";

export function formatCurrencyCents(cents: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format(cents / 100);
}

/** Total owed for a receipt. A dedicated function keeps this testable and
 * gives a single place to extend with line items/tax later. */
export function calculateReceiptTotalCents(payment: Pick<Payment, "amount_cents">) {
  return payment.amount_cents;
}

type ReceiptData = {
  booking: Pick<Booking, "id" | "event_type" | "organizer_email" | "organizer_phone" | "location">;
  payment: Pick<Payment, "id" | "external_transaction_id" | "amount_cents" | "status" | "updated_at">;
};

export async function generateReceiptPdf({ booking, payment }: ReceiptData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.09, 0.08, 0.07);
  const muted = rgb(0.44, 0.39, 0.36);

  let y = 780;
  const left = 56;

  const writeLine = (text: string, options: { size?: number; bold?: boolean; color?: typeof ink; gap?: number } = {}) => {
    const { size = 11, bold = false, color = ink, gap = 20 } = options;
    page.drawText(text, { x: left, y, size, font: bold ? boldFont : font, color });
    y -= gap;
  };

  writeLine("The Kitchen Player", { size: 22, bold: true, gap: 28 });
  writeLine("Payment Receipt", { size: 13, color: muted, gap: 32 });

  writeLine(`Receipt for booking ${booking.id}`, { bold: true });
  writeLine(`Event type: ${booking.event_type}`);
  writeLine(`Location: ${booking.location}`);
  writeLine(`Organizer email: ${booking.organizer_email}`);
  writeLine(`Organizer phone: ${booking.organizer_phone}`, { gap: 32 });

  writeLine("Payment details", { bold: true, gap: 24 });
  writeLine(`Reference: ${payment.external_transaction_id}`);
  writeLine(`Status: ${payment.status}`);
  writeLine(`Date: ${new Date(payment.updated_at).toLocaleString("en-ZA")}`, { gap: 32 });

  page.drawLine({
    start: { x: left, y },
    end: { x: 539, y },
    thickness: 1,
    color: rgb(0.85, 0.82, 0.78)
  });
  y -= 24;

  writeLine(`Total paid: ${formatCurrencyCents(calculateReceiptTotalCents(payment))}`, {
    size: 15,
    bold: true,
    gap: 40
  });

  page.drawText("Thank you for booking with The Kitchen Player.", {
    x: left,
    y,
    size: 10,
    font,
    color: muted
  });

  return doc.save();
}
