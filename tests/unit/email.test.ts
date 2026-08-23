import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "@/lib/email";

describe("sendEmail", () => {
  const originalApiKey = process.env.RESEND_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;

  beforeEach(() => {
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
  });

  afterEach(() => {
    process.env.RESEND_API_KEY = originalApiKey;
    process.env.EMAIL_FROM = originalFrom;
    vi.restoreAllMocks();
  });

  it("no-ops in demo mode without making a network call", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const result = await sendEmail({ to: "client@example.com", subject: "Test", html: "<p>Hi</p>" });

    expect(result).toEqual({ sent: false, reason: "demo-mode" });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends via the Resend API when configured", async () => {
    process.env.RESEND_API_KEY = "test-key";
    process.env.EMAIL_FROM = "noreply@example.com";
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));

    const result = await sendEmail({ to: "client@example.com", subject: "Test", html: "<p>Hi</p>" });

    expect(result).toEqual({ sent: true });
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.resend.com/emails",
      expect.objectContaining({ method: "POST" })
    );
  });
});
