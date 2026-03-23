"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm({
  apiPath,
  nextPath,
  buttonLabel = "Sign in",
  pendingLabel = "Signing in...",
}: {
  apiPath: string;
  nextPath: string;
  buttonLabel?: string;
  pendingLabel?: string;
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(apiPath, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
          nextPath,
        }),
      });

      const payload = (await response.json()) as { error?: string; nextPath?: string };

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to sign in.");
      }

      router.replace(payload.nextPath || nextPath);
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Unable to sign in.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
          Username
        </span>
        <input
          className="form-input"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
      </label>

      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
          Password
        </span>
        <input
          className="form-input"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>

      {error ? (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-500/12 px-4 py-3 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-[var(--color-ink)] disabled:opacity-60"
      >
        {pending ? pendingLabel : buttonLabel}
      </button>
    </form>
  );
}
