import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(_request: Request, { params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ message: "Login required." }, { status: 401 });
  }

  const admin = createSupabaseAdminClient();

  if (!admin) {
    return NextResponse.json({ message: "Receipts are not available right now." }, { status: 503 });
  }

  const { data: payment } = await admin.from("payments").select("*").eq("id", paymentId).maybeSingle();

  if (!payment || !payment.receipt_path) {
    return NextResponse.json({ message: "Receipt not found." }, { status: 404 });
  }

  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .eq("id", payment.booking_id)
    .maybeSingle();

  const isOwner = booking?.client_id === currentUser.id;
  const isAdmin = currentUser.profile?.role === "admin";

  if (!isOwner && !isAdmin) {
    return NextResponse.json({ message: "Not authorized." }, { status: 403 });
  }

  const { data: file, error } = await admin.storage.from("receipts").download(payment.receipt_path);

  if (error || !file) {
    return NextResponse.json({ message: "Could not load receipt." }, { status: 500 });
  }

  return new NextResponse(file, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="receipt-${booking?.id ?? paymentId}.pdf"`
    }
  });
}
