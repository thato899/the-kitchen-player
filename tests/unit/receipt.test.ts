import { describe, expect, it } from "vitest";
import { calculateReceiptTotalCents, formatCurrencyCents, generateReceiptPdf } from "@/lib/receipt";

describe("formatCurrencyCents", () => {
  const zarFormatter = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" });

  it("formats as ZAR currency", () => {
    expect(formatCurrencyCents(150000)).toMatch(/R/);
  });

  it("divides cents by 100 before formatting", () => {
    expect(formatCurrencyCents(150000)).toBe(zarFormatter.format(1500));
    expect(formatCurrencyCents(100)).toBe(zarFormatter.format(1));
    expect(formatCurrencyCents(0)).toBe(zarFormatter.format(0));
  });
});

describe("calculateReceiptTotalCents", () => {
  it("returns the payment amount", () => {
    expect(calculateReceiptTotalCents({ amount_cents: 300000 })).toBe(300000);
  });
});

describe("generateReceiptPdf", () => {
  it("produces a valid PDF document", async () => {
    const bytes = await generateReceiptPdf({
      booking: {
        id: "11111111-1111-1111-1111-111111111111",
        event_type: "Wedding",
        organizer_email: "client@example.com",
        organizer_phone: "0712345678",
        location: "Johannesburg"
      },
      payment: {
        id: "22222222-2222-2222-2222-222222222222",
        external_transaction_id: "33333333-3333-3333-3333-333333333333",
        amount_cents: 300000,
        status: "paid",
        updated_at: new Date().toISOString()
      }
    });

    const header = Buffer.from(bytes.slice(0, 5)).toString("utf8");
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(0);
  });
});
