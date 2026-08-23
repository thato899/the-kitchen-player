import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSiteUrl, isSupabaseConfigured } from "@/lib/config";
import { bookingRequestSchema, estimateBookingDepositCents } from "@/lib/booking-schema";
import { sendBookingConfirmationEmail } from "@/lib/email";
import { createBookingPaymentLink } from "@/lib/payments";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Booking } from "@/lib/supabase/types";

export async function POST(request: Request) {
  const formData = await request.formData();
  const rawBooking = Object.fromEntries(formData.entries());
  const parsed = bookingRequestSchema.safeParse(rawBooking);

  if (!parsed.success) {
    const redirectTo = new URL("/book", request.url);
    redirectTo.searchParams.set(
      "error",
      Object.values(parsed.error.flatten().fieldErrors)[0]?.[0] ?? "Booking request is invalid."
    );
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const siteUrl = getSiteUrl(request.url);
  const depositCents = estimateBookingDepositCents(parsed.data.eventSize);

  let booking: Booking;

  if (isSupabaseConfigured()) {
    const currentUser = await getCurrentUser();

    if (!currentUser) {
      return NextResponse.json({ message: "You must be logged in to submit a booking." }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();

    if (!admin) {
      return NextResponse.json({ message: "Booking storage is not available right now." }, { status: 503 });
    }

    const { data, error } = await admin
      .from("bookings")
      .insert({
        client_id: currentUser.id,
        event_type: parsed.data.eventType,
        audience: parsed.data.audience,
        event_size: parsed.data.eventSize,
        location: parsed.data.location,
        theme: parsed.data.theme || null,
        cooking_menu: parsed.data.cookingMenu,
        equipment: parsed.data.equipment || null,
        venue_size: parsed.data.venueSize,
        organizer_email: parsed.data.organizerEmail,
        organizer_phone: parsed.data.organizerPhone,
        status: "submitted",
        deposit_amount_cents: depositCents
      })
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json({ message: "Could not save your booking. Please try again." }, { status: 500 });
    }

    booking = data;

    try {
      await sendBookingConfirmationEmail({
        to: booking.organizer_email,
        eventType: booking.event_type,
        bookingId: booking.id
      });
    } catch (emailError) {
      console.error("Failed to send booking confirmation email", emailError);
    }
  } else {
    // Demo mode: no database configured, so build an in-memory booking just
    // to drive the payment-link flow end to end.
    booking = {
      id: crypto.randomUUID(),
      client_id: "demo",
      event_type: parsed.data.eventType,
      audience: parsed.data.audience,
      event_size: parsed.data.eventSize,
      location: parsed.data.location,
      theme: parsed.data.theme ?? null,
      cooking_menu: parsed.data.cookingMenu,
      equipment: parsed.data.equipment ?? null,
      venue_size: parsed.data.venueSize,
      organizer_email: parsed.data.organizerEmail,
      organizer_phone: parsed.data.organizerPhone,
      status: "submitted",
      deposit_amount_cents: depositCents,
      created_at: new Date().toISOString()
    };
  }

  const payment = await createBookingPaymentLink({ booking, amountCents: depositCents, siteUrl });

  if (typeof payment.paylinkUrl === "string") {
    return NextResponse.redirect(new URL(payment.paylinkUrl, request.url), { status: 303 });
  }

  return NextResponse.json(payment);
}
