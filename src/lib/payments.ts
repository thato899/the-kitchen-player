import { createPaymentLink, type IkhokhaPaymentLinkResponse } from "@/lib/ikhokha";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Booking, PaymentStatus } from "@/lib/supabase/types";

type CreateBookingPaymentLinkArgs = {
  booking: Booking;
  amountCents: number;
  siteUrl: string;
};

/**
 * Creates the iKhokha payment link for a booking and persists a matching
 * `payments` row (when Supabase is configured) so the webhook has something
 * to update. Falls back to iKhokha's own demo-mode response when
 * IKHOKHA_APP_ID/SECRET are not set.
 */
export async function createBookingPaymentLink({
  booking,
  amountCents,
  siteUrl
}: CreateBookingPaymentLinkArgs): Promise<IkhokhaPaymentLinkResponse> {
  const externalTransactionID = crypto.randomUUID();

  const payment = await createPaymentLink({
    entityID: process.env.IKHOKHA_ENTITY_ID ?? externalTransactionID,
    externalEntityID: booking.organizer_email,
    amount: amountCents,
    currency: "ZAR",
    requesterUrl: `${siteUrl}/book`,
    mode: (process.env.IKHOKHA_MODE as "live" | "test") ?? "live",
    description: `Deposit for ${booking.event_type} catering booking`,
    externalTransactionID,
    urls: {
      callbackUrl: `${siteUrl}/api/payments/ikhokha/callback`,
      successPageUrl: `${siteUrl}/payment-success?reference=${externalTransactionID}`,
      failurePageUrl: `${siteUrl}/payment-failed?reference=${externalTransactionID}`,
      cancelUrl: `${siteUrl}/book`
    }
  });

  const admin = createSupabaseAdminClient();

  if (admin) {
    await admin.from("payments").insert({
      booking_id: booking.id,
      paylink_id: payment.paylinkID ?? null,
      external_transaction_id: externalTransactionID,
      amount_cents: amountCents,
      status: "created",
      raw_payload: payment
    });
  }

  return payment;
}

const TERMINAL_STATUSES: PaymentStatus[] = ["paid", "failed", "cancelled"];

/**
 * Idempotency guard for webhook processing: only allow a transition when the
 * payment is still in a non-terminal state, or is being resent with the same
 * terminal status (a harmless retry). Prevents duplicate receipt emails from
 * a redelivered webhook.
 */
export function shouldAdvancePaymentStatus(current: PaymentStatus, incoming: PaymentStatus) {
  if (current === incoming) {
    return false;
  }

  return !TERMINAL_STATUSES.includes(current);
}
