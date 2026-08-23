import Link from "next/link";

export default function NotFound() {
  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">404</p>
        <h1>Page not found.</h1>
        <p>The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <Link className="button" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
