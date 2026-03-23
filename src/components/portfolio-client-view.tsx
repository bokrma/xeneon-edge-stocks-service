"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { useUiPreferences } from "@/hooks/use-ui-preferences";
import { formatCurrency, formatNumber, formatPercent, formatTimestamp } from "@/lib/format";
import {
  filterAndSortPortfolioRows,
  type PortfolioAssetFilter,
  type PortfolioSortDirection,
  type PortfolioSortField,
} from "@/lib/portfolio-view";
import type { PortfolioSnapshot } from "@/lib/types";

type PortfolioClientViewProps = {
  initialSnapshot: PortfolioSnapshot;
  endpoint: string;
  refreshEndpoint?: string;
  mode: "dashboard" | "embed";
};

const ASSET_FILTER_OPTIONS: Array<{
  value: PortfolioAssetFilter;
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "equity", label: "Stocks" },
  { value: "crypto", label: "Crypto" },
];

const SORT_FIELD_OPTIONS: Array<{
  value: PortfolioSortField;
  label: string;
}> = [
  { value: "displayOrder", label: "Default" },
  { value: "name", label: "Name" },
  { value: "units", label: "Quantity" },
  { value: "value", label: "Value" },
];

const VIEW_MODE_OPTIONS: Array<{
  value: "detailed" | "simple";
  label: string;
}> = [
  { value: "detailed", label: "Detailed" },
  { value: "simple", label: "Simple" },
];

export function PortfolioClientView({
  initialSnapshot,
  endpoint,
  refreshEndpoint,
  mode,
}: PortfolioClientViewProps) {
  const { privacyMode, setPrivacyMode, simpleView, setSimpleView } = useUiPreferences();
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [refreshState, setRefreshState] = useState<"idle" | "refreshing" | "error">("idle");
  const [searchQuery, setSearchQuery] = useState("");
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
    if (!refreshEndpoint) {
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
      return;
    }

    try {
      setRefreshState("refreshing");
      const response = await fetch(refreshEndpoint, {
        method: "POST",
        cache: "no-store",
      });
      const payload = (await response.json()) as PortfolioSnapshot | { error?: string };

      if (!response.ok || "rows" in payload === false) {
        throw new Error(
          "error" in payload && payload.error ? payload.error : "Refresh failed.",
        );
      }

      setSnapshot(payload);
      setRefreshState("idle");
    } catch {
      setRefreshState("error");
    }
  }, [endpoint, refreshEndpoint]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      void refreshSnapshot();
    }, snapshot.refreshIntervalMs);

    return () => window.clearInterval(timer);
  }, [refreshSnapshot, snapshot.refreshIntervalMs]);

  const compact = mode === "embed";
  const statusTone =
    refreshState === "error"
      ? "bad"
      : snapshot.staleCount > 0 || snapshot.missingCount > 0
        ? "warn"
        : "good";
  const visibleRows = useMemo(
    () =>
      filterAndSortPortfolioRows(snapshot.rows, {
        searchQuery,
        assetFilter,
        sortField,
        sortDirection,
      }),
    [assetFilter, searchQuery, snapshot.rows, sortDirection, sortField],
  );
  const hasViewFilters = searchQuery.trim().length > 0 || assetFilter !== "all";

  return (
    <div
      className={clsx(
        "relative isolate",
        compact
          ? "mx-auto w-full max-w-5xl"
          : "mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8",
      )}
    >
      {!compact ? (
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-[var(--color-soft)]">
              Xeneon Edge Portfolio
            </span>
            <div className="space-y-2">
              <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Live holdings, clean totals, and a read-only embed for your wall
                display.
              </h1>
              <p className="max-w-2xl text-sm leading-7 text-[var(--color-soft)] sm:text-base">
                The dashboard refreshes from the server cache every 60 seconds
                and keeps the portfolio total normalized to EUR.
              </p>
            </div>
          </div>
          <a
            href="/admin"
            className="inline-flex items-center justify-center rounded-full border border-[var(--color-line)] bg-white px-5 py-3 text-sm font-medium text-[var(--color-ink)] transition hover:-translate-y-0.5"
          >
            Open admin
          </a>
        </div>
      ) : null}

      <div
        className={clsx(
          "grid gap-4",
          compact ? "mb-4 grid-cols-3" : "mb-8 sm:grid-cols-3",
        )}
      >
        <MetricCard
          label="Total worth"
          value={maskSensitiveText(formatCurrency(snapshot.totalValueEur, "EUR"), privacyMode)}
          tone="neutral"
          compact={compact}
        />
        <MetricCard
          label="24h change"
          value={maskSensitiveText(
            formatCurrency(snapshot.totalDayChangeEur, "EUR"),
            privacyMode,
          )}
          hint={privacyMode ? "Values hidden" : formatPercent(snapshot.totalDayChangePercent)}
          tone={privacyMode ? "neutral" : snapshot.totalDayChangeEur >= 0 ? "good" : "bad"}
          compact={compact}
        />
        <MetricCard
          label={snapshot.quoteMode === "mock" ? "Feed mode" : "Quote status"}
          value={
            snapshot.quoteMode === "mock"
              ? "Mock feed"
              : snapshot.staleCount > 0 || snapshot.missingCount > 0
                ? "Partial"
                : "Live"
          }
          hint={
            snapshot.lastUpdatedAt
              ? formatTimestamp(snapshot.lastUpdatedAt)
              : "Waiting for first quote"
          }
          tone={statusTone}
          compact={compact}
        />
      </div>

      <section
        className={clsx(
          "mb-4 rounded-[1.5rem] border border-[var(--color-line)] bg-[var(--panel-bg)] p-4 shadow-[0_24px_80px_rgba(3,10,27,0.18)]",
          compact && "rounded-[1.2rem] p-3",
        )}
      >
        {compact ? (
          <div className="grid gap-3">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <ControlPillGroup
                label="View"
                options={VIEW_MODE_OPTIONS}
                value={simpleView ? "simple" : "detailed"}
                onChange={(nextValue) => setSimpleView(nextValue === "simple")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleButton
                  label="Privacy"
                  active={privacyMode}
                  activeText="Values + qty hidden"
                  inactiveText="Hide values + qty"
                  onClick={() => setPrivacyMode((current) => !current)}
                />
                {refreshEndpoint ? (
                  <ActionButton
                    label="Quotes"
                    text={refreshState === "refreshing" ? "Refreshing..." : "Refresh prices"}
                    onClick={() => {
                      void forceRefreshSnapshot();
                    }}
                  />
                ) : null}
              </div>
            </div>

            <ControlPillGroup
              label="Filter"
              options={ASSET_FILTER_OPTIONS}
              value={assetFilter}
              onChange={(nextValue) => setAssetFilter(nextValue)}
            />

            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <ControlPillGroup
                label="Sort by"
                options={SORT_FIELD_OPTIONS}
                value={sortField}
                onChange={(nextValue) => setSortField(nextValue)}
              />
              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                  Direction
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
                  }
                  className="form-input min-w-28 text-left"
                >
                  {sortDirection === "asc" ? "Ascending" : "Descending"}
                </button>
              </label>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="grid gap-3 xl:grid-cols-[minmax(0,1.8fr)_auto_auto]">
              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                  Search
                </span>
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search symbol or name"
                  className="form-input"
                />
              </label>

              <label className="block space-y-2">
                <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                  Filter
                </span>
                <select
                  value={assetFilter}
                  onChange={(event) => setAssetFilter(event.target.value as PortfolioAssetFilter)}
                  className="form-input"
                >
                  <option value="all">All assets</option>
                  <option value="equity">Stocks</option>
                  <option value="crypto">Crypto</option>
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <label className="block space-y-2">
                  <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                    Sort by
                  </span>
                  <select
                    value={sortField}
                    onChange={(event) => setSortField(event.target.value as PortfolioSortField)}
                    className="form-input"
                  >
                    <option value="displayOrder">Default order</option>
                    <option value="name">Name</option>
                    <option value="units">Quantity</option>
                    <option value="value">Value</option>
                  </select>
                </label>

                <label className="block space-y-2">
                  <span className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                    Direction
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSortDirection((current) => (current === "asc" ? "desc" : "asc"))
                    }
                    className="form-input min-w-28 text-left"
                  >
                    {sortDirection === "asc" ? "Ascending" : "Descending"}
                  </button>
                </label>
              </div>
            </div>

            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
              <ControlPillGroup
                label="View"
                options={VIEW_MODE_OPTIONS}
                value={simpleView ? "simple" : "detailed"}
                onChange={(nextValue) => setSimpleView(nextValue === "simple")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleButton
                  label="Privacy"
                  active={privacyMode}
                  activeText="Values + qty hidden"
                  inactiveText="Hide values + qty"
                  onClick={() => setPrivacyMode((current) => !current)}
                />
                {refreshEndpoint ? (
                  <ActionButton
                    label="Quotes"
                    text={refreshState === "refreshing" ? "Refreshing..." : "Refresh prices"}
                    onClick={() => {
                      void forceRefreshSnapshot();
                    }}
                  />
                ) : null}
              </div>
            </div>
          </div>
        )}
      </section>

      <section
        className={clsx(
          "overflow-hidden rounded-[2rem] border border-[var(--color-line)] bg-[var(--panel-bg)] shadow-[0_24px_80px_rgba(3,10,27,0.22)]",
          compact && "rounded-[1.5rem]",
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--color-line)] px-5 py-4">
          <div>
            <p className="text-sm font-medium text-white">Portfolio board</p>
            <p className="text-xs uppercase tracking-[0.24em] text-[var(--color-soft)]">
              {visibleRows.length} shown / {snapshot.rows.length} tracked
            </p>
          </div>
          <span
            className={clsx(
              "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
              statusTone === "good" && "bg-emerald-500/18 text-emerald-200",
              statusTone === "warn" && "bg-amber-500/18 text-amber-100",
              statusTone === "bad" && "bg-rose-500/18 text-rose-100",
            )}
          >
            {refreshState === "refreshing"
              ? "Refreshing"
              : refreshState === "error"
                ? "Offline"
                : "Server cached"}
          </span>
        </div>

        {visibleRows.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-lg font-medium text-white">
              {hasViewFilters ? "No matching assets" : "No holdings yet"}
            </p>
            <p className="mt-2 text-sm text-[var(--color-soft)]">
              {hasViewFilters
                ? "Try a different search or filter."
                : "Add your first stock or crypto position in the admin area."}
            </p>
          </div>
        ) : simpleView ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-[var(--color-line)]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                    <th className="px-5 py-4 font-medium">Asset</th>
                    <th className="px-5 py-4 font-medium">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)] text-sm">
                  {visibleRows.map((row) => (
                    <tr key={row.id} className="align-top text-white/92">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-semibold">{row.symbol}</span>
                          <span className="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--color-soft)]">
                            {row.assetType}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-white">
                        {maskSensitiveText(formatCurrency(row.marketValueEur, "EUR"), privacyMode)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-4 md:hidden">
              {visibleRows.map((row) => (
                <article
                  key={row.id}
                  className="flex items-center justify-between gap-4 rounded-[1.25rem] border border-[var(--color-line)] bg-white/4 p-4 text-white"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-semibold">{row.symbol}</h2>
                    <span className="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--color-soft)]">
                      {row.assetType}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-white">
                    {maskSensitiveText(formatCurrency(row.marketValueEur, "EUR"), privacyMode)}
                  </p>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-[var(--color-line)]">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
                    <th className="px-5 py-4 font-medium">Asset</th>
                    <th className="px-5 py-4 font-medium">Units</th>
                    <th className="px-5 py-4 font-medium">Price</th>
                    <th className="px-5 py-4 font-medium">Value</th>
                    <th className="px-5 py-4 font-medium">24h</th>
                    <th className="px-5 py-4 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-line)] text-sm">
                  {visibleRows.map((row) => (
                    <tr key={row.id} className="align-top text-white/92">
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-base font-semibold">{row.symbol}</span>
                            <span className="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--color-soft)]">
                              {row.assetType}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--color-soft)]">
                            {row.displayName ?? "Custom holding"}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-[var(--color-soft)]">
                        {maskSensitiveText(formatNumber(row.units), privacyMode)}
                      </td>
                      <td className="px-5 py-4">
                        {formatCurrency(row.price, row.nativeCurrency ?? "USD")}
                      </td>
                      <td className="px-5 py-4">
                        {maskSensitiveText(formatCurrency(row.marketValueEur, "EUR"), privacyMode)}
                      </td>
                      <td className="px-5 py-4">
                        <div
                          className={clsx(
                            "space-y-1 font-medium",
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
                      </td>
                      <td className="px-5 py-4 text-xs text-[var(--color-soft)]">
                        {row.isStale ? "Stale" : "Fresh"}
                        <div>{formatTimestamp(row.lastUpdatedAt)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-4 md:hidden">
              {visibleRows.map((row) => (
                <article
                  key={row.id}
                  className="rounded-[1.25rem] border border-[var(--color-line)] bg-white/4 p-4 text-white"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold">{row.symbol}</h2>
                        <span className="rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-[var(--color-soft)]">
                          {row.assetType}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--color-soft)]">
                        {row.displayName ?? "Custom holding"}
                      </p>
                    </div>
                    <span
                      className={clsx(
                        "rounded-full px-2.5 py-1 text-[11px]",
                        row.isStale
                          ? "bg-amber-500/20 text-amber-100"
                          : "bg-emerald-500/20 text-emerald-100",
                      )}
                    >
                      {row.isStale ? "Stale" : "Fresh"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <InfoPair
                      label="Units"
                      value={maskSensitiveText(formatNumber(row.units), privacyMode)}
                    />
                    <InfoPair
                      label="Price"
                      value={formatCurrency(row.price, row.nativeCurrency ?? "USD")}
                    />
                    <InfoPair
                      label="Value"
                      value={maskSensitiveText(
                        formatCurrency(row.marketValueEur, "EUR"),
                        privacyMode,
                      )}
                    />
                    <InfoPair
                      label="24h"
                      value={
                        privacyMode
                          ? "Hidden"
                          : `${formatCurrency(row.dayChangeEur, "EUR")} - ${formatPercent(row.dayChangePercent)}`
                      }
                    />
                  </div>
                  <p className="mt-3 text-xs text-[var(--color-soft)]">
                    {formatTimestamp(row.lastUpdatedAt)}
                  </p>
                </article>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  hint,
  tone,
  compact,
}: {
  label: string;
  value: string;
  hint?: string;
  tone: "neutral" | "good" | "bad" | "warn";
  compact: boolean;
}) {
  return (
    <article
      className={clsx(
        "rounded-[1.75rem] border border-[var(--color-line)] bg-[var(--panel-bg)] px-5 py-4 shadow-[0_24px_80px_rgba(3,10,27,0.18)]",
        compact && "rounded-[1.2rem] px-3 py-3",
      )}
    >
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <p
        className={clsx(
          "mt-3 text-2xl font-semibold tracking-tight text-white",
          compact && "mt-2 text-lg",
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

function InfoPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-[10px] uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <p className="font-medium text-white">{value}</p>
    </div>
  );
}

function ControlPillGroup<TValue extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: TValue; label: string }>;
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

function ToggleButton({
  label,
  active,
  activeText,
  inactiveText,
  onClick,
}: {
  label: string;
  active: boolean;
  activeText: string;
  inactiveText: string;
  onClick: () => void;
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
          "w-full rounded-full border px-4 py-3 text-sm font-medium transition lg:min-w-44",
          active
            ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-ink)]"
            : "border-[var(--color-line)] bg-white/6 text-white hover:bg-white/10",
        )}
      >
        {active ? activeText : inactiveText}
      </button>
    </div>
  );
}

function ActionButton({
  label,
  text,
  onClick,
}: {
  label: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--color-soft)]">
        {label}
      </p>
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-full border border-[var(--color-line)] bg-white/6 px-4 py-3 text-sm font-medium text-white transition hover:bg-white/10 lg:min-w-44"
      >
        {text}
      </button>
    </div>
  );
}

function maskSensitiveText(value: string, hidden: boolean) {
  return hidden ? "Hidden" : value;
}
