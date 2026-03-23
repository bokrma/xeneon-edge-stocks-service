"use client";

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { startTransition, useEffect, useEffectEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useUiPreferences } from "@/hooks/use-ui-preferences";
import { formatCurrency, formatNumber, formatPercent, formatTimestamp } from "@/lib/format";
import type { AssetType, HoldingRecord, PortfolioSnapshot } from "@/lib/types";

type AdminPanelProps = {
  initialHoldings: HoldingRecord[];
  initialSnapshot: PortfolioSnapshot;
  embedUrl: string;
  widgetEmbedUrl: string;
  displayLoginUrl: string;
  username: string;
};

type HoldingFormState = {
  symbol: string;
  displayName: string;
  assetType: AssetType;
  units: string;
};

const EMPTY_FORM: HoldingFormState = {
  symbol: "",
  displayName: "",
  assetType: "equity",
  units: "1",
};

export function AdminPanel({
  initialHoldings,
  initialSnapshot,
  embedUrl,
  widgetEmbedUrl,
  displayLoginUrl,
  username,
}: AdminPanelProps) {
  const router = useRouter();
  const { privacyMode, setPrivacyMode } = useUiPreferences();
  const [holdings, setHoldings] = useState(initialHoldings);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [selectedId, setSelectedId] = useState<string | null>(initialHoldings[0]?.id ?? null);
  const [form, setForm] = useState<HoldingFormState>(
    initialHoldings[0] ? mapHoldingToForm(initialHoldings[0]) : EMPTY_FORM,
  );
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [refreshPending, setRefreshPending] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const selectedHolding = holdings.find((holding) => holding.id === selectedId) ?? null;
  const rowsById = new Map(snapshot.rows.map((row) => [row.id, row]));

  async function loadAdminState() {
    const [holdingsResponse, portfolioResponse] = await Promise.all([
      fetch("/api/holdings", { cache: "no-store" }),
      fetch("/api/portfolio", { cache: "no-store" }),
    ]);

    if (!holdingsResponse.ok || !portfolioResponse.ok) {
      throw new Error("Failed to refresh admin data.");
    }

    const nextHoldings = (await holdingsResponse.json()) as HoldingRecord[];
    const nextSnapshot = (await portfolioResponse.json()) as PortfolioSnapshot;

    setHoldings(nextHoldings);
    setSnapshot(nextSnapshot);

    if (selectedId) {
      const refreshedSelection = nextHoldings.find((holding) => holding.id === selectedId);
      if (refreshedSelection) {
        setForm(mapHoldingToForm(refreshedSelection));
      } else {
        setSelectedId(nextHoldings[0]?.id ?? null);
        setForm(nextHoldings[0] ? mapHoldingToForm(nextHoldings[0]) : EMPTY_FORM);
      }
    }
  }

  const pollAdminState = useEffectEvent(() => {
    void loadAdminState();
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      pollAdminState();
    }, snapshot.refreshIntervalMs);

    return () => window.clearInterval(timer);
  }, [snapshot.refreshIntervalMs]);

  async function submitHolding(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setFeedback(null);

    try {
      const response = await fetch(selectedId ? `/api/holdings/${selectedId}` : "/api/holdings", {
        method: selectedId ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          symbol: form.symbol,
          displayName: form.displayName,
          assetType: form.assetType,
          units: form.units,
        }),
      });

      const payload = (await response.json()) as HoldingRecord | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Unable to save holding.");
      }

      await loadAdminState();
      setSelectedId(payload.id);
      setForm(mapHoldingToForm(payload));
      setFeedback({
        type: "success",
        text: selectedId ? "Holding updated." : "Holding added.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to save holding.",
      });
    } finally {
      setPending(false);
    }
  }

  async function deleteSelectedHolding() {
    if (!selectedId) {
      return;
    }

    const confirmed = window.confirm("Delete this holding?");
    if (!confirmed) {
      return;
    }

    setPending(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/holdings/${selectedId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error ?? "Unable to delete holding.");
      }

      const nextHoldings = holdings.filter((holding) => holding.id !== selectedId);
      const nextSelection = nextHoldings[0] ?? null;

      setSelectedId(nextSelection?.id ?? null);
      setForm(nextSelection ? mapHoldingToForm(nextSelection) : EMPTY_FORM);
      await loadAdminState();
      setFeedback({
        type: "success",
        text: "Holding deleted.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to delete holding.",
      });
    } finally {
      setPending(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    router.push("/admin/login");
    router.refresh();
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = holdings.findIndex((holding) => holding.id === active.id);
    const newIndex = holdings.findIndex((holding) => holding.id === over.id);

    if (oldIndex < 0 || newIndex < 0) {
      return;
    }

    const reordered = [...holdings];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);
    const normalized = reordered.map((holding, index) => ({
      ...holding,
      displayOrder: index,
    }));

    setHoldings(normalized);

    try {
      const response = await fetch("/api/holdings/reorder", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: normalized.map((holding) => holding.id),
        }),
      });

      if (!response.ok) {
        throw new Error("Unable to save the new order.");
      }

      setFeedback({
        type: "success",
        text: "Display order updated.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      await loadAdminState();
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to save the new order.",
      });
    }
  }

  async function refreshQuotes() {
    setRefreshPending(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/portfolio/refresh", {
        method: "POST",
      });
      const payload = (await response.json()) as PortfolioSnapshot | { error: string };

      if (!response.ok || "error" in payload) {
        throw new Error("error" in payload ? payload.error : "Unable to refresh quotes.");
      }

      setSnapshot(payload);
      setFeedback({
        type: "success",
        text: "Quotes refreshed.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error instanceof Error ? error.message : "Unable to refresh quotes.",
      });
    } finally {
      setRefreshPending(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <section className="rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-6 shadow-[0_24px_80px_rgba(3,10,27,0.22)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--color-soft)]">
              Admin console
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-white">
              Control what the iframe shows.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-[var(--color-soft)]">
              Logged in as {username}. Add holdings, adjust units, and drag the list
              into the exact order you want on the Xeneon Edge screen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPrivacyMode((current) => !current)}
              className={clsx(
                "inline-flex items-center justify-center rounded-full border px-4 py-2 text-sm font-medium transition",
                privacyMode
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-ink)]"
                  : "border-[var(--color-line)] text-white",
              )}
            >
              {privacyMode ? "Values + qty hidden" : "Hide values + qty"}
            </button>
            <button
              type="button"
              onClick={() => {
                void refreshQuotes();
              }}
              disabled={refreshPending}
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {refreshPending ? "Refreshing quotes..." : "Refresh prices"}
            </button>
            <a
              href={displayLoginUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-white"
            >
              Open display login
            </a>
            <a
              href={embedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white px-4 py-2 text-sm font-medium text-[var(--color-ink)]"
            >
              Open embed
            </a>
            <a
              href={widgetEmbedUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-white"
            >
              Open widget embed
            </a>
            <button
              type="button"
              onClick={() => {
                void handleLogout();
              }}
              className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-white"
            >
              Logout
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <AdminMetric
          label="Portfolio value"
          value={maskSensitiveText(formatCurrency(snapshot.totalValueEur, "EUR"), privacyMode)}
        />
        <AdminMetric
          label="24h change"
          value={maskSensitiveText(
            formatCurrency(snapshot.totalDayChangeEur, "EUR"),
            privacyMode,
          )}
          hint={privacyMode ? "Values hidden" : formatPercent(snapshot.totalDayChangePercent)}
          tone={privacyMode ? "neutral" : snapshot.totalDayChangeEur >= 0 ? "good" : "bad"}
        />
        <AdminMetric
          label="Quote health"
          value={
            snapshot.missingCount > 0
              ? "Missing quotes"
              : snapshot.staleCount > 0
                ? "Delayed feed"
                : "Live"
          }
          hint={
            snapshot.lastUpdatedAt
              ? formatTimestamp(snapshot.lastUpdatedAt)
              : "Waiting for first quote"
          }
          tone={snapshot.missingCount > 0 || snapshot.staleCount > 0 ? "warn" : "good"}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[380px_minmax(0,1fr)]">
        <section className="rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-5 shadow-[0_24px_80px_rgba(3,10,27,0.18)]">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {selectedHolding ? `Edit ${selectedHolding.symbol}` : "Add holding"}
              </h2>
              <p className="text-sm text-[var(--color-soft)]">
                Changes save to the server and appear in the iframe list order.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setForm(EMPTY_FORM);
                setFeedback(null);
              }}
              className="rounded-full border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]"
            >
              New
            </button>
          </div>

          <form className="space-y-4" onSubmit={submitHolding}>
            <Field label="Symbol">
              <input
                value={form.symbol}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    symbol: event.target.value.toUpperCase(),
                  }))
                }
                className="form-input"
                placeholder="AAPL or BTC"
                required
              />
            </Field>

            <Field label="Name">
              <input
                value={form.displayName}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    displayName: event.target.value,
                  }))
                }
                className="form-input"
                placeholder="Apple Inc."
              />
            </Field>

            <Field label="Asset type">
              <div className="grid grid-cols-2 gap-3">
                {(["equity", "crypto"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        assetType: option,
                      }))
                    }
                    className={clsx(
                      "rounded-2xl border px-4 py-3 text-sm font-medium capitalize transition",
                      form.assetType === option
                        ? "border-white bg-white text-[var(--color-ink)]"
                        : "border-[var(--color-line)] text-white/80",
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Units">
              <input
                value={form.units}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    units: event.target.value,
                  }))
                }
                className="form-input"
                inputMode="decimal"
                placeholder="1.25"
                required
              />
            </Field>

            {feedback ? (
              <div
                className={clsx(
                  "rounded-2xl border px-4 py-3 text-sm",
                  feedback.type === "success"
                    ? "border-emerald-400/30 bg-emerald-500/12 text-emerald-100"
                    : "border-rose-400/30 bg-rose-500/12 text-rose-100",
                )}
              >
                {feedback.text}
              </div>
            ) : null}

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={pending}
                className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-medium text-[var(--color-ink)] disabled:opacity-60"
              >
                {pending ? "Saving..." : selectedId ? "Save changes" : "Add holding"}
              </button>
              {selectedId ? (
                <button
                  type="button"
                  onClick={() => {
                    void deleteSelectedHolding();
                  }}
                  disabled={pending}
                  className="inline-flex items-center justify-center rounded-full border border-rose-400/30 px-5 py-3 text-sm font-medium text-rose-100 disabled:opacity-60"
                >
                  Delete
                </button>
              ) : null}
            </div>
          </form>
        </section>

        <section className="rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-5 shadow-[0_24px_80px_rgba(3,10,27,0.18)]">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-white">Display order</h2>
              <p className="text-sm text-[var(--color-soft)]">
                Drag cards to match the order you want in the public iframe.
              </p>
            </div>
            <div className="rounded-full border border-[var(--color-line)] px-3 py-1.5 text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
              {holdings.length} holdings
            </div>
          </div>

          {holdings.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-[var(--color-line)] px-4 py-10 text-center text-sm text-[var(--color-soft)]">
              No holdings saved yet.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
              <div className="space-y-3">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={(event) => {
                    void handleDragEnd(event);
                  }}
                >
                  <SortableContext
                    items={holdings.map((holding) => holding.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-3">
                      {holdings.map((holding) => (
                        <SortableHoldingCard
                          key={holding.id}
                          holding={holding}
                          selected={holding.id === selectedId}
                          value={rowsById.get(holding.id)?.marketValueEur ?? null}
                          privacyMode={privacyMode}
                          onSelect={() => {
                            setSelectedId(holding.id);
                            setForm(mapHoldingToForm(holding));
                            setFeedback(null);
                          }}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              </div>

              <div className="overflow-hidden rounded-[1.75rem] border border-[var(--color-line)]">
                <div className="border-b border-[var(--color-line)] px-4 py-3">
                  <p className="text-sm font-medium text-white">Live preview</p>
                  <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                    Public iframe payload
                  </p>
                </div>
                <div className="divide-y divide-[var(--color-line)]">
                  {snapshot.rows.map((row) => (
                    <div
                      key={row.id}
                      className="grid gap-3 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white">{row.symbol}</p>
                          <span className="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-[0.22em] text-[var(--color-soft)]">
                            {row.assetType}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--color-soft)]">
                          {row.displayName ?? "Custom holding"}
                          {privacyMode ? "" : ` - ${formatNumber(row.units)} units`}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-medium text-white">
                          {maskSensitiveText(
                            formatCurrency(row.marketValueEur, "EUR"),
                            privacyMode,
                          )}
                        </p>
                        <p className="text-xs text-[var(--color-soft)]">
                          {formatCurrency(row.price, row.nativeCurrency ?? "USD")}
                        </p>
                      </div>
                      <div
                        className={clsx(
                          "text-left text-sm font-medium sm:text-right",
                          privacyMode
                            ? "text-[var(--color-soft)]"
                            : (row.dayChangeEur ?? 0) >= 0
                            ? "text-emerald-300"
                            : "text-rose-300",
                        )}
                      >
                        <p>
                          {maskSensitiveText(
                            formatCurrency(row.dayChangeEur, "EUR"),
                            privacyMode,
                          )}
                        </p>
                        <p className="text-xs">
                          {maskSensitiveText(
                            formatPercent(row.dayChangePercent),
                            privacyMode,
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function mapHoldingToForm(holding: HoldingRecord): HoldingFormState {
  return {
    symbol: holding.symbol,
    displayName: holding.displayName ?? "",
    assetType: holding.assetType,
    units: String(holding.units),
  };
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function AdminMetric({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "neutral" | "good" | "bad" | "warn";
}) {
  return (
    <article className="rounded-[1.75rem] border border-[var(--color-line)] bg-[var(--panel-bg)] px-5 py-4 shadow-[0_24px_80px_rgba(3,10,27,0.18)]">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <p
        className={clsx(
          "mt-3 text-2xl font-semibold text-white",
          tone === "good" && "text-emerald-200",
          tone === "bad" && "text-rose-200",
          tone === "warn" && "text-amber-100",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs text-[var(--color-soft)]">{hint}</p> : null}
    </article>
  );
}

function SortableHoldingCard({
  holding,
  selected,
  value,
  privacyMode,
  onSelect,
}: {
  holding: HoldingRecord;
  selected: boolean;
  value: number | null;
  privacyMode: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: holding.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <button
      ref={setNodeRef}
      style={style}
      type="button"
      onClick={onSelect}
      className={clsx(
        "flex w-full items-center justify-between gap-3 rounded-[1.4rem] border p-4 text-left transition",
        selected
          ? "border-white/30 bg-white/11"
          : "border-[var(--color-line)] bg-white/5 hover:bg-white/8",
      )}
    >
      <div className="min-w-0">
        <p className="font-semibold text-white">{holding.symbol}</p>
        <p className="truncate text-xs text-[var(--color-soft)]">
          {holding.displayName ?? "Custom holding"}
          {privacyMode ? "" : ` - ${formatNumber(holding.units)} units`}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-medium text-white">
            {maskSensitiveText(formatCurrency(value, "EUR"), privacyMode)}
          </p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--color-soft)]">
            #{holding.displayOrder + 1}
          </p>
        </div>
        <span
          {...attributes}
          {...listeners}
          className="cursor-grab rounded-full border border-[var(--color-line)] px-3 py-2 text-[10px] uppercase tracking-[0.22em] text-[var(--color-soft)]"
        >
          Drag
        </span>
      </div>
    </button>
  );
}

function maskSensitiveText(value: string, hidden: boolean) {
  return hidden ? "Hidden" : value;
}

