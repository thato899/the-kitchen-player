import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/config";

const eventTypes = ["Wedding", "Birthday", "Corporate", "Funeral", "Private dinner", "Community event"];

export default async function BookPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const currentUser = await getCurrentUser();

  if (isSupabaseConfigured() && !currentUser) {
    return (
      <main className="section">
        <div className="card card-body">
          <p className="eyebrow">Verified client booking</p>
          <h1>Log in to plan your event.</h1>
          <p>Create a verified profile or log in to submit a booking request and payment link.</p>
          <div className="form-actions">
            <Link className="button" href="/login?next=/book">
              Login
            </Link>
            <Link className="button secondary" href="/register">
              Create profile
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Verified client booking</p>
          <h1>Plan your event.</h1>
        </div>
        <p>
          {isSupabaseConfigured()
            ? "Submitting this form creates a booking on your profile and a deposit payment link."
            : "Supabase isn't configured, so this runs in demo mode: the booking isn't saved, but the payment link flow still works end to end."}
        </p>
      </div>

      {params.error ? (
        <p role="alert" className="card card-body">
          {params.error}
        </p>
      ) : null}

      <form className="card card-body" action="/api/bookings" method="post">
        <div className="form-grid">
          <label className="field">
            Event type
            <select name="eventType" required>
              <option value="">Choose one</option>
              {eventTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Audience
            <input name="audience" placeholder="Family, executives, students" required />
          </label>
          <label className="field">
            Name and surname
            <input name="name" required defaultValue={currentUser?.profile?.full_name ?? ""} />
          </label>
          <label className="field">
            Event size or guest count
            <input name="eventSize" placeholder="80 guests" required />
          </label>
          <label className="field">
            Location
            <input name="location" required />
          </label>
          <label className="field">
            Theme
            <input name="theme" placeholder="Elegant black tie, traditional, casual" />
          </label>
          <label className="field full">
            Cooking menu
            <textarea name="cookingMenu" placeholder="Main meals, sides, desserts, dietary needs" required />
          </label>
          <label className="field full">
            Equipment
            <textarea name="equipment" placeholder="Tables, chairs, chafing dishes, mobile cooking station" />
          </label>
          <label className="field">
            Venue size
            <input name="venueSize" placeholder="Small hall, outdoor marquee, 300m2" required />
          </label>
          <label className="field">
            Organizer email
            <input name="organizerEmail" type="email" required defaultValue={currentUser?.email ?? ""} />
          </label>
          <label className="field">
            Organizer phone
            <input name="organizerPhone" required defaultValue={currentUser?.profile?.phone ?? ""} />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit">Create booking request</button>
        </div>
      </form>
    </main>
  );
}
