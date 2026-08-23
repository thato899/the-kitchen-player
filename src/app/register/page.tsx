import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";

export default async function RegisterPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();

  if (currentUser) {
    redirect(currentUser.profile?.role === "admin" ? "/admin" : "/book");
  }

  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">Verified profile</p>
        <h1>Create profile</h1>
        <p>
          Profiles store client contact details and a verification status
          before bookings can be paid.
        </p>
        {!isSupabaseConfigured() ? (
          <p role="alert">
            Supabase isn&apos;t configured yet, so accounts can&apos;t be created. Set
            NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable registration.
          </p>
        ) : null}
        {params.error ? <p role="alert">{params.error}</p> : null}
        <form className="form-grid" action="/api/auth/register" method="post">
          <label className="field">
            Name and surname
            <input name="name" required minLength={2} />
          </label>
          <label className="field">
            Email
            <input type="email" name="email" required />
          </label>
          <label className="field">
            Phone
            <input name="phone" />
          </label>
          <label className="field">
            Password
            <input type="password" name="password" required minLength={8} />
          </label>
          <div className="form-actions">
            <button type="submit">Create account</button>
          </div>
        </form>
      </div>
    </main>
  );
}
