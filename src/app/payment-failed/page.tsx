import Link from "next/link";

export default async function PaymentFailedPage({
  searchParams
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">Payment not completed</p>
        <h1>Your payment didn&apos;t go through.</h1>
        <p>
          Reference <strong>{params.reference ?? "unknown"}</strong>. No deposit was charged. You can try
          again from your booking, or contact us if you keep seeing this.
        </p>
        <Link className="button" href="/book">
          Try again
        </Link>
      </div>
    </main>
  );
}
