import { describe, expect, it } from "vitest";
import { shouldAdvancePaymentStatus } from "@/lib/payments";

describe("shouldAdvancePaymentStatus", () => {
  it("allows a transition from created to paid", () => {
    expect(shouldAdvancePaymentStatus("created", "paid")).toBe(true);
  });

  it("allows a transition from created to failed", () => {
    expect(shouldAdvancePaymentStatus("created", "failed")).toBe(true);
  });

  it("rejects a duplicate webhook delivery with the same status", () => {
    expect(shouldAdvancePaymentStatus("paid", "paid")).toBe(false);
  });

  it("rejects moving out of a terminal state", () => {
    expect(shouldAdvancePaymentStatus("paid", "failed")).toBe(false);
    expect(shouldAdvancePaymentStatus("failed", "paid")).toBe(false);
    expect(shouldAdvancePaymentStatus("cancelled", "paid")).toBe(false);
  });
});
