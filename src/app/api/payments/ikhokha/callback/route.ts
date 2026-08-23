import { NextResponse } from "next/server";
import { createIkhokhaSignature } from "@/lib/ikhokha";
import { sendReceiptEmail } from "@/lib/email";
import { shouldAdvancePaymentStatus } from "@/lib/payments";
import { formatCurrencyCents, generateReceiptPdf } from "@/lib/receipt";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PaymentStatus } from "@/lib/supabase/types";

function toPaymentStatus(ikhokhaStatus: string): PaymentStatus {
  return ikhokhaStatus === "SUCCESS" ? "paid" : "failed";
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const appId = request.headers.get("ik-appid");
  const signature = request.headers.get("ik-sign");
  const expectedAppId = process.env.IKHOKHA_APP_ID;
  const appSecret = process.env.IKHOKHA_APP_SECRET;

  if (expectedAppId && appId !== expectedAppId) {
    return NextResponse.json({ message: "Invalid app id." }, { status: 401 });
  }

  if (appSecret) {
    const callbackUrl = new URL(request.url);
    const expectedSignature = createIkhokhaSignature(callbackUrl.pathname, rawBody, appSecret);

    if (signature !== expectedSignature) {
      return NextResponse.json({ message: "Invalid webhook signature." }, { status: 401 });
    }
  }

  let body: {
    paylinkID?: string;
    status: "SUCCESS" | "FAILURE";
    externalTransactionID: string;
    responseCode: string;
  };

  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ message: "Invalid webhook payload." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();

  if (!admin) {
    // Nothing persisted (demo mode) -- just acknowledge receipt.
    return NextResponse.json({ received: true, payment: body });
  }

  const { data: payment, error: paymentLookupError } = await admin
    .from("payments")
    .select("*")
    .eq("external_transaction_id", body.externalTransactionID)
    .maybeSingle();

  if (paymentLookupError || !payment) {
    return NextResponse.json({ message: "Unknown payment reference." }, { status: 404 });
  }

  const incomingStatus = toPaymentStatus(body.status);

  if (!shouldAdvancePaymentStatus(payment.status, incomingStatus)) {
    return NextResponse.json({ received: true, alreadyProcessed: true });
  }

  const { data: updatedRows, error: updateError } = await admin
    .from("payments")
    .update({ status: incomingStatus, raw_payload: body, updated_at: new Date().toISOString() })
    .eq("id", payment.id)
    .eq("status", payment.status)
    .select("*");

  if (updateError || !updatedRows || updatedRows.length === 0) {
    // Lost the race to another webhook delivery -- treat as already handled.
    return NextResponse.json({ received: true, alreadyProcessed: true });
  }

  const updatedPayment = updatedRows[0];

  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .eq("id", payment.booking_id)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ received: true, payment: updatedPayment });
  }

  if (incomingStatus === "paid") {
    await admin.from("bookings").update({ status: "paid" }).eq("id", booking.id);

    try {
      const pdfBytes = await generateReceiptPdf({ booking, payment: updatedPayment });
      const receiptPath = `${booking.id}/${updatedPayment.id}.pdf`;

      await admin.storage.from("receipts").upload(receiptPath, Buffer.from(pdfBytes), {
        contentType: "application/pdf",
        upsert: true
      });

      await admin.from("payments").update({ receipt_path: receiptPath }).eq("id", updatedPayment.id);

      await sendReceiptEmail({
        to: booking.organizer_email,
        bookingId: booking.id,
        amountLabel: formatCurrencyCents(updatedPayment.amount_cents),
        pdfBytes
      });
    } catch (receiptError) {
      console.error("Failed to generate or send receipt", receiptError);
    }
  } else {
    await admin.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);
  }

  return NextResponse.json({ received: true, payment: updatedPayment });
}
