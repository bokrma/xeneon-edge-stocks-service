import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { canAccessDisplay } from "@/lib/auth";

export default async function DisplayLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const nextPath = next?.startsWith("/") ? next : "/embed/widgets";

  if (await canAccessDisplay()) {
    redirect(nextPath);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl items-center px-4 py-8 sm:px-6">
      <div className="grid w-full gap-6 lg:grid-cols-[1.1fr_440px]">
        <section className="rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-8 shadow-[0_24px_80px_rgba(3,10,27,0.22)]">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--color-soft)]">
            Xeneon Edge Display Access
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white">
            Sign in once on the display, then keep the embed URL clean.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--color-soft)]">
            This read-only login is intended for the wall display. It grants access
            to the classic and widget embed pages without putting a bearer token in
            the URL.
          </p>
        </section>

        <section className="rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-8 shadow-[0_24px_80px_rgba(3,10,27,0.22)]">
          <h2 className="text-2xl font-semibold text-white">Display sign in</h2>
          <p className="mt-2 text-sm text-[var(--color-soft)]">
            Credentials are read from your server environment.
          </p>
          <div className="mt-6">
            <LoginForm
              apiPath="/api/display/login"
              nextPath={nextPath}
              buttonLabel="Unlock display"
              pendingLabel="Unlocking..."
            />
          </div>
        </section>
      </div>
    </main>
  );
}
