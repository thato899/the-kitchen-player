import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string; registered?: string; next?: string }>;
}) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(currentUser.profile?.role === "admin" ? "/admin" : "/book");
  }

  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">Client access</p>
        <h1>Login</h1>
        {!isSupabaseConfigured() ? (
          <p role="alert">
            Supabase isn&apos;t configured yet, so accounts can&apos;t be created or signed into. Set
            NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable login.
          </p>
        ) : (
          <p>Log in with your verified client profile to submit a booking.</p>
        )}
        {params.registered ? <p role="status">Account created. You can log in now.</p> : null}
        {params.error ? <p role="alert">{params.error}</p> : null}
        <form className="form-grid" action="/api/auth/login" method="post">
          <input type="hidden" name="next" value={params.next ?? "/book"} />
          <label className="field full">
            Email
            <input type="email" name="email" required />
          </label>
          <label className="field full">
            Password
            <input type="password" name="password" required />
          </label>
          <div className="form-actions">
            <button type="submit">Login</button>
            <Link className="button secondary" href="/register">
              Create profile
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
