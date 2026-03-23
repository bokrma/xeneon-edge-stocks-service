"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useUiPreferences } from "@/hooks/use-ui-preferences";
import { formatCurrency, formatPercent, formatTimestamp } from "@/lib/format";
import {
  filterAndSortPortfolioRows,
  type PortfolioAssetFilter,
  type PortfolioSortDirection,
  type PortfolioSortField,
} from "@/lib/portfolio-view";
import type { PortfolioSnapshot } from "@/lib/types";

type EmbedWidgetBoardProps = {
  initialSnapshot: PortfolioSnapshot;
  endpoint: string;
  refreshEndpoint: string;
};

const FILTER_OPTIONS: Array<{
  value: PortfolioAssetFilter;
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "equity", label: "Stocks" },
  { value: "crypto", label: "Crypto" },
];

const SORT_OPTIONS: Array<{
  value: PortfolioSortField;
  label: string;
}> = [
  { value: "displayOrder", label: "Manual" },
  { value: "value", label: "Value" },
  { value: "name", label: "Name" },
];

const DETAIL_OPTIONS = [
  { value: "minimal", label: "Minimal" },
  { value: "maximal", label: "Maximal" },
] as const;

type WidgetDetailMode = (typeof DETAIL_OPTIONS)[number]["value"];

export function EmbedWidgetBoard({
  initialSnapshot,
  endpoint,
  refreshEndpoint,
}: EmbedWidgetBoardProps) {
  const { simpleView, setSimpleView, privacyMode, setPrivacyMode } = useUiPreferences();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [refreshState, setRefreshState] = useState<"idle" | "refreshing" | "error">("idle");
  const [controlsOpen, setControlsOpen] = useState(false);
  const [assetFilter, setAssetFilter] = useState<PortfolioAssetFilter>("all");
  const [sortField, setSortField] = useState<PortfolioSortField>("displayOrder");
  const [sortDirection, setSortDirection] = useState<PortfolioSortDirection>("asc");

  const refreshSnapshot = useCallback(async () => {
    try {
      setRefreshState("refreshing");
      const response = await fetch(endpoint, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Refresh failed.");
      }

      const nextSnapshot = (await response.json()) as PortfolioSnapshot;
      setSnapshot(nextSnapshot);
      setRefreshState("idle");
    } catch {
      setRefreshState("error");
    }
  }, [endpoint]);

  const forceRefreshSnapshot = useCallback(async () => {
    try {
      setRefreshState("refreshing");
      const response = await fetch(refreshEndpoint, {
        method: "POST",
        cache: "no-store",
      });
      const payload = (await response.json()) as PortfolioSnapshot | { error?: string };

      if (!response.ok || !("rows" in payload)) {
        throw new Error(
          "error" in payload && payload.error ? payload.error : "Refresh failed.",
        );
      }

      setSnapshot(payload);
      setRefreshState("idle");
    } catch {
      setRefreshState("error");
    }
  }, [refreshEndpoint]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshSnapshot();
    }, snapshot.refreshIntervalMs);

    return () => window.clearInterval(timer);
  }, [refreshSnapshot, snapshot.refreshIntervalMs]);

  const visibleRows = useMemo(
    () =>
      filterAndSortPortfolioRows(snapshot.rows, {
        searchQuery: "",
        assetFilter,
        sortField,
        sortDirection,
      }),
    [assetFilter, snapshot.rows, sortDirection, sortField],
  );

  const totalVisibleValue = visibleRows.reduce(
    (total, row) => total + (row.marketValueEur ?? 0),
    0,
  );
  const totalVisibleChange = visibleRows.reduce(
    (total, row) => total + (row.dayChangeEur ?? 0),
    0,
  );
  const detailMode: WidgetDetailMode = simpleView ? "minimal" : "maximal";
  const compactGridClass =
    detailMode === "minimal"
      ? "[grid-template-columns:repeat(auto-fit,minmax(min(100%,11.5rem),1fr))]"
      : "[grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))]";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
      <section className="sticky top-0 z-20">
        <div className="relative rounded-[1.5rem] border border-[var(--color-line)] bg-[rgba(7,14,29,0.9)] px-4 py-3 shadow-[0_24px_80px_rgba(3,10,27,0.24)] backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[var(--color-soft)]">
                Widget Embed
              </p>
              <h1 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">
                Xeneon widget board
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusPill
                label="Worth"
                value={maskSensitiveText(formatCurrency(totalVisibleValue, "EUR"), privacyMode)}
              />
              <StatusPill label="Cards" value={String(visibleRows.length)} />
              <StatusPill
                label="Updated"
                value={
                  snapshot.lastUpdatedAt
                    ? formatTimestamp(snapshot.lastUpdatedAt)
                    : "Waiting"
                }
                tone={refreshState === "error" ? "bad" : "neutral"}
              />
              <button
                type="button"
                aria-expanded={controlsOpen}
                aria-label={controlsOpen ? "Hide controls" : "Show controls"}
                onClick={() => setControlsOpen((current) => !current)}
                className={clsx(
                  "inline-flex h-11 w-11 items-center justify-center rounded-full border transition",
                  controlsOpen
                    ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-ink)]"
                    : "border-[var(--color-line)] bg-white/6 text-white hover:bg-white/10",
                )}
              >
                <span className="sr-only">
                  {controlsOpen ? "Hide controls" : "Show controls"}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="block h-0.5 w-4 rounded-full bg-current" />
                  <span className="block h-0.5 w-4 rounded-full bg-current" />
                  <span className="block h-0.5 w-4 rounded-full bg-current" />
                </span>
              </button>
            </div>
          </div>

          {controlsOpen ? (
            <div className="absolute inset-x-0 top-[calc(100%+0.65rem)] rounded-[1.5rem] border border-[var(--color-line)] bg-[rgba(6,12,24,0.96)] p-4 shadow-[0_30px_80px_rgba(0,0,0,0.35)]">
              <div className="grid gap-4 lg:grid-cols-2">
                <ChipGroup
                  label="Filter"
                  options={FILTER_OPTIONS}
                  value={assetFilter}
                  onChange={setAssetFilter}
                />
                <ChipGroup
                  label="Sort"
                  options={SORT_OPTIONS}
                  value={sortField}
                  onChange={setSortField}
                />
                <ChipGroup
                  label="Details"
                  options={DETAIL_OPTIONS}
                  value={detailMode}
                  onChange={(nextMode) => setSimpleView(nextMode === "minimal")}
                />
                <ActionPill
                  label="Direction"
                  text={sortDirection === "asc" ? "Ascending" : "Descending"}
                  onClick={() =>
                    setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
                  }
                />
                <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
                  <ActionPill
                    label="Privacy"
                    text={privacyMode ? "Values + qty hidden" : "Hide values + qty"}
                    active={privacyMode}
                    onClick={() => setPrivacyMode((current) => !current)}
                  />
                  <ActionPill
                    label="Refresh"
                    text={refreshState === "refreshing" ? "Refreshing..." : "Refresh prices"}
                    onClick={() => {
                      void forceRefreshSnapshot();
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatusPill
                  label="Visible worth"
                  value={maskSensitiveText(formatCurrency(totalVisibleValue, "EUR"), privacyMode)}
                />
                <StatusPill
                  label="Visible 24h"
                  value={maskSensitiveText(formatCurrency(totalVisibleChange, "EUR"), privacyMode)}
                  tone={privacyMode ? "neutral" : totalVisibleChange >= 0 ? "good" : "bad"}
                />
                <StatusPill label="Cards" value={String(visibleRows.length)} />
                <StatusPill
                  label="Updated"
                  value={
                    snapshot.lastUpdatedAt
                      ? formatTimestamp(snapshot.lastUpdatedAt)
                      : "Waiting"
                  }
                  tone={refreshState === "error" ? "bad" : "neutral"}
                />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section
        className={clsx("grid gap-3 pb-4", compactGridClass)}
        data-testid="widget-grid"
      >
        {visibleRows.map((row) => (
          <article
            key={row.id}
            className="group rounded-[1.5rem] border border-[var(--color-line)] bg-[linear-gradient(180deg,rgba(17,31,58,0.94),rgba(7,13,27,0.94))] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.22)] transition hover:-translate-y-0.5"
          >
            {detailMode === "minimal" ? (
              <div className="grid gap-3">
                <div className="min-w-0">
                  <p className="line-clamp-2 text-base font-semibold tracking-tight text-white">
                    {row.displayName ?? row.symbol}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat
                    label="Value"
                    value={maskSensitiveText(
                      formatCurrency(row.marketValueEur, "EUR"),
                      privacyMode,
                    )}
                    compact
                  />
                  <MiniStat
                    label="Price"
                    value={formatCurrency(row.price, row.nativeCurrency ?? "USD")}
                    compact
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="text-2xl font-semibold tracking-tight text-white">
                        {row.symbol}
                      </h2>
                      <span
                        className={clsx(
                          "rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.22em]",
                          row.assetType === "crypto"
                            ? "border-cyan-300/20 bg-cyan-400/10 text-cyan-100"
                            : "border-amber-300/20 bg-amber-400/10 text-amber-100",
                        )}
                      >
                        {row.assetType}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-[var(--color-soft)]">
                      {row.displayName ?? "Custom holding"}
                    </p>
                  </div>
                  <span
                    className={clsx(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium",
                      row.isStale
                        ? "bg-amber-500/18 text-amber-100"
                        : "bg-emerald-500/18 text-emerald-100",
                    )}
                  >
                    {row.isStale ? "Stale" : "Fresh"}
                  </span>
                </div>

                <div className="grid gap-3">
                  <div className="rounded-[1.1rem] border border-white/8 bg-black/10 px-3 py-3">
                    <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--color-soft)]">
                      Value
                    </p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-white">
                      {maskSensitiveText(formatCurrency(row.marketValueEur, "EUR"), privacyMode)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <MiniStat
                      label="Price"
                      value={formatCurrency(row.price, row.nativeCurrency ?? "USD")}
                    />
                    <MiniStat
                      label="24h"
                      value={maskSensitiveText(
                        formatCurrency(row.dayChangeEur, "EUR"),
                        privacyMode,
                      )}
                      tone={
                        privacyMode ? "neutral" : (row.dayChangeEur ?? 0) >= 0 ? "good" : "bad"
                      }
                      hint={privacyMode ? undefined : formatPercent(row.dayChangePercent)}
                    />
                  </div>
                </div>
              </>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

function StatusPill({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "good" | "bad";
}) {
  return (
    <article className="rounded-[1.1rem] border border-[var(--color-line)] bg-white/5 px-3 py-3">
      <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--color-soft)]">
        {label}
      </p>
      <p
        className={clsx(
          "mt-2 text-sm font-semibold text-white",
          tone === "good" && "text-emerald-200",
          tone === "bad" && "text-rose-200",
        )}
      >
        {value}
      </p>
    </article>
  );
}

function MiniStat({
  label,
  value,
  tone = "neutral",
  hint,
  compact = false,
}: {
  label: string;
  value: string;
  tone?: "neutral" | "good" | "bad";
  hint?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={clsx(
        "rounded-[1rem] border border-white/8 bg-black/10",
        compact ? "px-2.5 py-2.5" : "px-3 py-3",
      )}
    >
      <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--color-soft)]">
        {label}
      </p>
      <p
        className={clsx(
          compact ? "mt-1.5 text-sm font-semibold text-white" : "mt-2 text-base font-semibold text-white",
          tone === "good" && "text-emerald-200",
          tone === "bad" && "text-rose-200",
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className={clsx("text-[var(--color-soft)]", compact ? "mt-0.5 text-[11px]" : "mt-1 text-xs")}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ChipGroup<TValue extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ value: TValue; label: string }>;
  value: TValue;
  onChange: (nextValue: TValue) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={clsx(
              "rounded-full border px-3 py-2 text-sm font-medium transition",
              option.value === value
                ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-ink)]"
                : "border-[var(--color-line)] bg-white/6 text-white hover:bg-white/10",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ActionPill({
  label,
  text,
  onClick,
  active = false,
}: {
  label: string;
  text: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <button
        type="button"
        onClick={onClick}
        className={clsx(
          "w-full rounded-full border px-4 py-3 text-sm font-medium transition lg:min-w-40",
          active
            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-ink)]"
            : "border-[var(--color-line)] bg-white/6 text-white hover:bg-white/10",
        )}
      >
        {text}
      </button>
    </div>
  );
}

function maskSensitiveText(value: string, hidden: boolean) {
  return hidden ? "Hidden" : value;
}
