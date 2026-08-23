import { isEmailConfigured } from "@/lib/config";

type SendEmailArgs = {
  to: string;
  subject: string;
  html: string;
  attachment?: { filename: string; base64Content: string };
};

export type SendEmailResult = { sent: true } | { sent: false; reason: string };

/**
 * Sends transactional email via the Resend HTTP API (a plain fetch call, no
 * SDK dependency). When RESEND_API_KEY/EMAIL_FROM are not configured this is
 * a logged no-op, matching the iKhokha demo-mode pattern in src/lib/ikhokha.ts.
 */
export async function sendEmail({ to, subject, html, attachment }: SendEmailArgs): Promise<SendEmailResult> {
  if (!isEmailConfigured()) {
    console.info(`[demo mode] Skipped email "${subject}" to ${to}.`);
    return { sent: false, reason: "demo-mode" };
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
      attachments: attachment
        ? [{ filename: attachment.filename, content: attachment.base64Content }]
        : undefined
    })
  });

  if (!response.ok) {
    console.error(`Failed to send email "${subject}" to ${to}: ${response.status}`);
    return { sent: false, reason: `resend-error-${response.status}` };
  }

  return { sent: true };
}

export function sendBookingConfirmationEmail(args: { to: string; eventType: string; bookingId: string }) {
  return sendEmail({
    to: args.to,
    subject: "Your Kitchen Player booking request",
    html: `<p>Thanks for your booking request for <strong>${args.eventType}</strong>.</p>
<p>Reference: ${args.bookingId}</p>
<p>We'll confirm details once your deposit payment is received.</p>`
  });
}

export function sendReceiptEmail(args: {
  to: string;
  bookingId: string;
  amountLabel: string;
  pdfBytes: Uint8Array;
}) {
  return sendEmail({
    to: args.to,
    subject: "Your Kitchen Player payment receipt",
    html: `<p>Your payment of <strong>${args.amountLabel}</strong> for booking ${args.bookingId} was received.</p>
<p>Your receipt is attached.</p>`,
    attachment: {
      filename: `receipt-${args.bookingId}.pdf`,
      base64Content: Buffer.from(args.pdfBytes).toString("base64")
    }
  });
}
