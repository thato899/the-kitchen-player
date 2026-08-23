import Link from "next/link";

export default async function PaymentSuccessPage({
  searchParams
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">Payment received</p>
        <h1>Thank you for your deposit.</h1>
        <p>
          Reference <strong>{params.reference ?? "unknown"}</strong>. We&apos;ll email your receipt once
          the payment is confirmed, and follow up to finalize your event details.
        </p>
        <Link className="button" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
