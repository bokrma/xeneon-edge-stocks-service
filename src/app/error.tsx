"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[var(--color-bg)] text-white">
        <main className="mx-auto flex min-h-screen w-full max-w-xl items-center justify-center px-4">
          <div className="rounded-[2rem] border border-rose-400/30 bg-[var(--panel-bg)] p-8 text-center shadow-[0_24px_80px_rgba(3,10,27,0.22)]">
            <p className="text-xs uppercase tracking-[0.3em] text-rose-200">
              Application error
            </p>
            <h1 className="mt-4 text-3xl font-semibold text-white">
              The portfolio screen could not render.
            </h1>
            <p className="mt-3 text-sm leading-7 text-[var(--color-soft)]">
              {error.message || "Unexpected server error."}
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-[var(--color-ink)]"
            >
              Retry
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
