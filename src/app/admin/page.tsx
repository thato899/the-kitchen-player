import { isSupabaseConfigured } from "@/lib/config";
import { formatCurrencyCents } from "@/lib/receipt";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Booking, BookingStatus, Expense, GalleryAlbum, Payment } from "@/lib/supabase/types";

const PENDING_BOOKING_STATUSES: BookingStatus[] = ["submitted", "quoted", "payment_pending"];

async function loadDashboardData() {
  const admin = createSupabaseAdminClient();

  if (!admin) {
    return null;
  }

  const [paymentsResult, expensesResult, bookingsResult, albumsResult] = await Promise.all([
    admin.from("payments").select("*").order("created_at", { ascending: false }).limit(10),
    admin.from("expenses").select("*").order("spent_at", { ascending: false }).limit(10),
    admin.from("bookings").select("*").order("created_at", { ascending: false }).limit(10),
    admin.from("gallery_albums").select("*").order("created_at", { ascending: false })
  ]);

  const payments = (paymentsResult.data ?? []) as Payment[];
  const expenses = (expensesResult.data ?? []) as Expense[];
  const bookings = (bookingsResult.data ?? []) as Booking[];
  const albums = (albumsResult.data ?? []) as GalleryAlbum[];

  const [{ data: paidPayments }, { data: allExpenses }, { count: pendingBookingCount }] = await Promise.all([
    admin.from("payments").select("amount_cents").eq("status", "paid"),
    admin.from("expenses").select("amount_cents"),
    admin
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .in("status", PENDING_BOOKING_STATUSES)
  ]);

  const revenueCents = (paidPayments ?? []).reduce((sum, row) => sum + row.amount_cents, 0);
  const expensesCents = (allExpenses ?? []).reduce((sum, row) => sum + row.amount_cents, 0);

  const bookingById = new Map(bookings.map((booking) => [booking.id, booking]));

  return {
    revenueCents,
    expensesCents,
    pendingBookingCount: pendingBookingCount ?? 0,
    payments,
    bookings,
    albums,
    expenses,
    bookingById
  };
}

export default async function AdminPage({
  searchParams
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const data = isSupabaseConfigured() ? await loadDashboardData() : null;

  return (
    <main className="section">
      <div className="section-head">
        <div>
          <p className="eyebrow">Admin dashboard</p>
          <h1>Operations overview.</h1>
        </div>
        <p>
          Gallery uploads, payment tracking, expenses, and booking follow-up for The Kitchen
          Player.
        </p>
      </div>

      {!data ? (
        <p role="status" className="card card-body">
          Running in demo mode: Supabase isn&apos;t configured, so this dashboard shows placeholder
          data. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and
          SUPABASE_SERVICE_ROLE_KEY to see live figures.
        </p>
      ) : null}

      {params.error ? (
        <p role="alert" className="card card-body">
          {params.error}
        </p>
      ) : null}

      <div className="dashboard">
        <section className="card card-body">
          <div className="stat-row">
            <div className="stat">
              <span>Revenue tracked</span>
              <h2>{formatCurrencyCents(data?.revenueCents ?? 0)}</h2>
            </div>
            <div className="stat">
              <span>Expenses</span>
              <h2>{formatCurrencyCents(data?.expensesCents ?? 0)}</h2>
            </div>
            <div className="stat">
              <span>Pending bookings</span>
              <h2>{data?.pendingBookingCount ?? 0}</h2>
            </div>
          </div>

          <h2 style={{ marginTop: 28 }}>Payment activity</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Status</th>
                <th>Amount</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.payments.length === 0 ? (
                <tr>
                  <td>{data ? "No payments yet" : "Demo data pending"}</td>
                  <td>{data ? "-" : "Awaiting integration"}</td>
                  <td>R0</td>
                  <td>-</td>
                </tr>
              ) : (
                data.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{data.bookingById.get(payment.booking_id)?.event_type ?? payment.external_transaction_id}</td>
                    <td>{payment.status}</td>
                    <td>{formatCurrencyCents(payment.amount_cents)}</td>
                    <td>
                      {payment.receipt_path ? (
                        <a href={`/api/receipts/${payment.id}`} target="_blank" rel="noreferrer">
                          View
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h2 style={{ marginTop: 28 }}>Recent bookings</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Event type</th>
                <th>Location</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.bookings.length === 0 ? (
                <tr>
                  <td colSpan={3}>No bookings yet</td>
                </tr>
              ) : (
                data.bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.event_type}</td>
                    <td>{booking.location}</td>
                    <td>{booking.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <h2 style={{ marginTop: 28 }}>Expenses</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Amount</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {!data || data.expenses.length === 0 ? (
                <tr>
                  <td colSpan={3}>No expenses logged yet</td>
                </tr>
              ) : (
                data.expenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>{expense.title}</td>
                    <td>{formatCurrencyCents(expense.amount_cents)}</td>
                    <td>{expense.spent_at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {data ? (
            <form className="form-grid" action="/api/admin/expenses" method="post" style={{ marginTop: 16 }}>
              <label className="field">
                Title
                <input name="title" required minLength={2} />
              </label>
              <label className="field">
                Amount (ZAR)
                <input name="amount" type="number" min="0.01" step="0.01" required />
              </label>
              <label className="field">
                Date
                <input name="spentAt" type="date" />
              </label>
              <div className="form-actions">
                <button type="submit">Log expense</button>
              </div>
            </form>
          ) : null}
        </section>

        <aside className="card card-body">
          <h2>Gallery albums</h2>
          <p>Upload images, add an event story, and optionally attach a display price.</p>

          {data ? (
            <>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
                {data.albums.length === 0 ? <li>No albums yet.</li> : null}
                {data.albums.map((album) => (
                  <li
                    key={album.id}
                    style={{
                      border: "1px solid var(--line)",
                      borderRadius: 8,
                      padding: 12,
                      display: "grid",
                      gap: 6
                    }}
                  >
                    <strong>{album.title}</strong>
                    <span>{album.is_published ? "Published" : "Unpublished"}</span>
                    <div className="form-actions" style={{ marginTop: 0 }}>
                      <form action={`/api/admin/gallery/${album.id}/publish`} method="post">
                        <input type="hidden" name="publish" value={album.is_published ? "false" : "true"} />
                        <button type="submit">{album.is_published ? "Unpublish" : "Publish"}</button>
                      </form>
                      <form action={`/api/admin/gallery/${album.id}/delete`} method="post">
                        <button type="submit">Delete</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>

              <form
                className="form-grid"
                action="/api/admin/gallery"
                method="post"
                encType="multipart/form-data"
                style={{ marginTop: 18 }}
              >
                <label className="field full">
                  Title
                  <input name="title" required minLength={2} />
                </label>
                <label className="field full">
                  Story
                  <input name="story" required minLength={2} />
                </label>
                <label className="field full">
                  Price tag
                  <input name="priceTag" placeholder="From R8,500" />
                </label>
                <label className="field full">
                  Cover image
                  <input name="image" type="file" accept="image/*" required />
                </label>
                <div className="form-actions">
                  <button type="submit">Add album</button>
                </div>
              </form>
            </>
          ) : (
            <button type="button" disabled>
              Add album
            </button>
          )}
        </aside>
      </div>
    </main>
  );
}
