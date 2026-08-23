"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="section">
      <div className="card card-body">
        <p className="eyebrow">Something went wrong</p>
        <h1>An unexpected error occurred.</h1>
        <p>Please try again, or head back home.</p>
        <div className="form-actions">
          <button type="button" onClick={() => reset()}>
            Try again
          </button>
          <Link className="button secondary" href="/">
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
