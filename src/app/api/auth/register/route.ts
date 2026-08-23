import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveRoleForEmail } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const registerSchema = z.object({
  name: z.string().min(2, "Name and surname are required."),
  email: z.string().email("A valid email address is required."),
  phone: z.string().trim().optional(),
  password: z.string().min(8, "Password must be at least 8 characters.")
});

export async function POST(request: Request) {
  const formData = await request.formData();
  const raw = Object.fromEntries(formData.entries());
  const redirectTo = new URL("/register", request.url);

  if (!isSupabaseConfigured()) {
    redirectTo.searchParams.set(
      "error",
      "Account creation needs Supabase credentials configured on the server."
    );
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const parsed = registerSchema.safeParse(raw);

  if (!parsed.success) {
    redirectTo.searchParams.set("error", parsed.error.issues[0]?.message ?? "Invalid registration details.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    redirectTo.searchParams.set("error", "Account creation is not available right now.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { full_name: parsed.data.name } }
  });

  if (error || !data.user) {
    redirectTo.searchParams.set("error", error?.message ?? "Could not create your account.");
    return NextResponse.redirect(redirectTo, { status: 303 });
  }

  const admin = createSupabaseAdminClient();

  if (admin) {
    await admin.from("profiles").upsert({
      id: data.user.id,
      full_name: parsed.data.name,
      phone: parsed.data.phone || null,
      role: resolveRoleForEmail(parsed.data.email, process.env.ADMIN_EMAILS)
    });
  }

  const loginRedirect = new URL("/login", request.url);
  loginRedirect.searchParams.set("registered", "1");
  return NextResponse.redirect(loginRedirect, { status: 303 });
}
