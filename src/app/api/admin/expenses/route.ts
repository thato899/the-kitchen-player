import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const expenseSchema = z.object({
  title: z.string().min(2, "Title is required."),
  amount: z.coerce.number().positive("Amount must be greater than zero."),
  spentAt: z.string().optional()
});

export async function POST(request: Request) {
  const admin = await requireAdmin();

  if (!admin) {
    return NextResponse.json({ message: "Not authorized." }, { status: 403 });
  }

  const formData = await request.formData();
  const redirectTo = new URL("/admin", request.url);

  const parsed = expenseSchema.safeParse({
    title: formData.get("title"),
    amount: formData.get("amount"),
    spentAt: formData.get("spentAt") || undefined
  });

  if (!parsed.success) {
    redirectTo.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid expense.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const supabaseAdmin = createSupabaseAdminClient();

  if (supabaseAdmin) {
    await supabaseAdmin.from("expenses").insert({
      title: parsed.data.title,
      amount_cents: Math.round(parsed.data.amount * 100),
      spent_at: parsed.data.spentAt || new Date().toISOString().slice(0, 10)
    });
  }

  return NextResponse.redirect(redirectTo, { status: 303 });
}
