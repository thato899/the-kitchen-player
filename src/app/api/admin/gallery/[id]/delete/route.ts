import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json({ message: "Not authorized." }, { status: 403 });
  }

  const supabaseAdmin = createSupabaseAdminClient();

  if (supabaseAdmin) {
    await supabaseAdmin.from("gallery_albums").delete().eq("id", id);
  }

  return NextResponse.redirect(new URL("/admin", request.url), { status: 303 });
}
