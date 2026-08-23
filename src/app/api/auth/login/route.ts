import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email("A valid email address is required."),
  password: z.string().min(1, "Password is required."),
  next: z.string().optional()
});

export async function POST(request: Request) {
  const formData = await request.formData();
  const raw = Object.fromEntries(formData.entries());
  const redirectTo = new URL("/login", request.url);

  if (!isSupabaseConfigured()) {
    redirectTo.searchParams.set("error", "Login needs Supabase credentials configured on the server.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const parsed = loginSchema.safeParse(raw);

  if (!parsed.success) {
    redirectTo.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid login details.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    redirectTo.searchParams.set("error", "Login is not available right now.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password
  });

  if (error) {
    redirectTo.searchParams.set("error", "Invalid email or password.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const nextPath = parsed.data.next && parsed.data.next.startsWith("/") ? parsed.data.next : "/book";
  return NextResponse.redirect(new URL(nextPath, request.url), { status: 303 });
}
