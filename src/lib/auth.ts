import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/supabase/types";

export type CurrentUser = {
  id: string;
  email: string | null;
  profile: Profile | null;
};

/**
 * Resolves the role a newly registered account should get. An email that
 * matches the comma-separated ADMIN_EMAILS allowlist becomes an admin;
 * everyone else is a regular client. Kept pure so it is unit-testable
 * without a database.
 */
export function resolveRoleForEmail(email: string, adminEmailsEnvValue: string | undefined) {
  const allowlist = (adminEmailsEnvValue ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return allowlist.includes(email.trim().toLowerCase()) ? "admin" : "client";
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return null;
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();

  return { id: user.id, email: user.email ?? null, profile: profile ?? null };
}

export async function requireAdmin() {
  const currentUser = await getCurrentUser();

  if (!currentUser || currentUser.profile?.role !== "admin") {
    return null;
  }

  return currentUser;
}
