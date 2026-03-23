import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { fetchFxRates, fetchQuotesForHoldings, resolveCryptoProviderId } from "@/lib/market-data";
import { reorderHoldingsSchema, holdingInputSchema } from "@/lib/validations";
import type { AssetType, HoldingRecord, PortfolioSnapshot } from "@/lib/types";

const FX_REFRESH_MS = 12 * 60 * 60 * 1000;

const globalRefreshState = globalThis as typeof globalThis & {
  portfolioRefreshPromise?: Promise<void> | null;
};

function toAssetType(value: "EQUITY" | "CRYPTO"): AssetType {
  return value === "CRYPTO" ? "crypto" : "equity";
}

function toDbAssetType(value: AssetType) {
  return value === "crypto" ? "CRYPTO" : "EQUITY";
}

function decimalToNumber(value: Prisma.Decimal | number | string) {
  return Number(value);
}

function mapHolding(record: {
  id: string;
  symbol: string;
  displayName: string | null;
  assetType: "EQUITY" | "CRYPTO";
  units: Prisma.Decimal;
  displayOrder: number;
  providerAssetId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): HoldingRecord {
  return {
    id: record.id,
    symbol: record.symbol,
    displayName: record.displayName,
    assetType: toAssetType(record.assetType),
    units: decimalToNumber(record.units),
    displayOrder: record.displayOrder,
    providerAssetId: record.providerAssetId,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function quoteKey(assetType: AssetType, symbol: string) {
  return `${assetType}:${symbol}`;
}

function needsFxRefresh(fetchedAt: Date | undefined) {
  if (!fetchedAt) {
    return true;
  }

  return Date.now() - fetchedAt.getTime() > FX_REFRESH_MS;
}

async function listHoldingsRaw() {
  return db.holding.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
  });
}

async function withRefreshLock(task: () => Promise<void>) {
  if (!globalRefreshState.portfolioRefreshPromise) {
    globalRefreshState.portfolioRefreshPromise = task().finally(() => {
      globalRefreshState.portfolioRefreshPromise = null;
    });
  } else {
    await globalRefreshState.portfolioRefreshPromise;
    return withRefreshLock(task);
  }

  await globalRefreshState.portfolioRefreshPromise;
}

async function refreshQuoteCacheIfNeeded(
  holdings: HoldingRecord[],
  options?: { forceRefresh?: boolean },
) {
  if (holdings.length === 0) {
    return;
  }

  const env = getEnv();
  const forceRefresh = options?.forceRefresh ?? false;
  const now = Date.now();
  const currentQuotes = await db.quoteCache.findMany({
    where: {
      OR: holdings.map((holding) => ({
        symbol: holding.symbol,
        assetType: toDbAssetType(holding.assetType),
      })),
    },
  });
  const quoteMap = new Map(
    currentQuotes.map((quote) => [
      quoteKey(toAssetType(quote.assetType), quote.symbol),
      quote,
    ]),
  );
  const shouldRefreshQuotes = holdings.some((holding) => {
    const current = quoteMap.get(quoteKey(holding.assetType, holding.symbol));
    if (!current) {
      return true;
    }

    return now - current.fetchedAt.getTime() > env.POLLING_INTERVAL_MS;
  });

  const currentRates = await db.fxRate.findMany({
    where: {
      currency: {
        in: ["EUR", "USD"],
      },
    },
  });
  const fxMap = new Map(currentRates.map((rate) => [rate.currency, rate]));
  const shouldRefreshFx =
    needsFxRefresh(fxMap.get("EUR")?.fetchedAt) || needsFxRefresh(fxMap.get("USD")?.fetchedAt);

  if (!forceRefresh && !shouldRefreshQuotes && !shouldRefreshFx) {
    return;
  }

  await withRefreshLock(async () => {
    const quotes =
      forceRefresh || shouldRefreshQuotes ? await fetchQuotesForHoldings(holdings) : [];

    if (quotes.length > 0) {
      await db.$transaction(
        quotes.map((quote) =>
          db.quoteCache.upsert({
            where: {
              symbol_assetType: {
                symbol: quote.symbol,
                assetType: toDbAssetType(quote.assetType),
              },
            },
            create: {
              symbol: quote.symbol,
              assetType: toDbAssetType(quote.assetType),
              providerAssetId: quote.providerAssetId,
              currency: quote.currency,
              price: quote.price.toString(),
              changeAmount: quote.changeAmount.toString(),
              changePercent: quote.changePercent.toString(),
              source: quote.source,
              fetchedAt: quote.fetchedAt,
            },
            update: {
              providerAssetId: quote.providerAssetId,
              currency: quote.currency,
              price: quote.price.toString(),
              changeAmount: quote.changeAmount.toString(),
              changePercent: quote.changePercent.toString(),
              source: quote.source,
              fetchedAt: quote.fetchedAt,
            },
          }),
        ),
      );

      const providerIdUpdates = quotes.filter(
        (quote) =>
          quote.assetType === "crypto" &&
          quote.providerAssetId &&
          holdings.some(
            (holding) =>
              holding.assetType === "crypto" &&
              holding.symbol === quote.symbol &&
              !holding.providerAssetId,
          ),
      );

      if (providerIdUpdates.length > 0) {
        await db.$transaction(
          providerIdUpdates.map((quote) =>
            db.holding.updateMany({
              where: {
                symbol: quote.symbol,
                assetType: toDbAssetType(quote.assetType),
                providerAssetId: null,
              },
              data: {
                providerAssetId: quote.providerAssetId,
              },
            }),
          ),
        );
      }
    }

    if (forceRefresh || shouldRefreshFx) {
      const fxRates = await fetchFxRates(["EUR", "USD"]);
      await db.$transaction(
        fxRates.map((rate) =>
          db.fxRate.upsert({
            where: { currency: rate.currency },
            create: {
              currency: rate.currency,
              rateToEur: rate.rateToEur.toString(),
              fetchedAt: rate.fetchedAt,
            },
            update: {
              rateToEur: rate.rateToEur.toString(),
              fetchedAt: rate.fetchedAt,
            },
          }),
        ),
      );
    }
  });
}

export async function listHoldings() {
  const holdings = await listHoldingsRaw();
  return holdings.map(mapHolding);
}

export async function getPortfolioSnapshot(options?: {
  forceRefresh?: boolean;
}): Promise<PortfolioSnapshot> {
  const env = getEnv();
  const holdings = await listHoldings();

  await refreshQuoteCacheIfNeeded(holdings, options);

  const quoteRows = await db.quoteCache.findMany({
    where: {
      OR:
        holdings.length === 0
          ? undefined
          : holdings.map((holding) => ({
              symbol: holding.symbol,
              assetType: toDbAssetType(holding.assetType),
            })),
    },
  });
  const fxRows = await db.fxRate.findMany({
    where: {
      currency: {
        in: ["EUR", "USD"],
      },
    },
  });

  const quoteMap = new Map(
    quoteRows.map((quote) => [quoteKey(toAssetType(quote.assetType), quote.symbol), quote]),
  );
  const fxMap = new Map(fxRows.map((rate) => [rate.currency, rate]));
  const now = Date.now();

  const rows = holdings.map((holding) => {
    const quote = quoteMap.get(quoteKey(holding.assetType, holding.symbol));
    const rate = fxMap.get(quote?.currency ?? "EUR");
    const price = quote ? decimalToNumber(quote.price) : null;
    const rateToEur =
      quote?.currency === "EUR" ? 1 : rate ? decimalToNumber(rate.rateToEur) : null;
    const marketValueEur =
      price !== null && rateToEur !== null ? holding.units * price * rateToEur : null;
    const dayChangeEur =
      quote && rateToEur !== null
        ? holding.units * decimalToNumber(quote.changeAmount) * rateToEur
        : null;
    const lastUpdatedAt = quote?.fetchedAt.toISOString() ?? null;
    const isStale = !quote || now - quote.fetchedAt.getTime() > env.POLLING_INTERVAL_MS * 2;

    return {
      id: holding.id,
      symbol: holding.symbol,
      displayName: holding.displayName,
      assetType: holding.assetType,
      units: holding.units,
      displayOrder: holding.displayOrder,
      price,
      nativeCurrency: quote?.currency ?? null,
      marketValueEur,
      dayChangeEur,
      dayChangePercent: quote ? decimalToNumber(quote.changePercent) : null,
      quoteSource: quote?.source ?? null,
      lastUpdatedAt,
      isStale,
    };
  });

  const totalValueEur = rows.reduce((total, row) => total + (row.marketValueEur ?? 0), 0);
  const totalDayChangeEur = rows.reduce((total, row) => total + (row.dayChangeEur ?? 0), 0);
  const baseValue = totalValueEur - totalDayChangeEur;
  const totalDayChangePercent = baseValue > 0 ? (totalDayChangeEur / baseValue) * 100 : null;
  const lastUpdatedAt =
    rows
      .map((row) => row.lastUpdatedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;

  return {
    rows,
    totalValueEur: Number(totalValueEur.toFixed(2)),
    totalDayChangeEur: Number(totalDayChangeEur.toFixed(2)),
    totalDayChangePercent:
      totalDayChangePercent === null ? null : Number(totalDayChangePercent.toFixed(2)),
    lastUpdatedAt,
    staleCount: rows.filter((row) => row.isStale).length,
    missingCount: rows.filter((row) => row.price === null).length,
    refreshIntervalMs: env.POLLING_INTERVAL_MS,
    quoteMode: env.MARKET_DATA_MODE,
    baseCurrency: "EUR",
  };
}

export async function createHolding(input: unknown) {
  const parsed = holdingInputSchema.parse(input);
  const displayOrder = await db.holding.count();
  const providerAssetId =
    parsed.assetType === "crypto"
      ? await resolveCryptoProviderId(parsed.symbol, parsed.displayName)
      : null;

  const record = await db.holding.create({
    data: {
      symbol: parsed.symbol,
      displayName: parsed.displayName,
      assetType: toDbAssetType(parsed.assetType),
      units: parsed.units.toString(),
      displayOrder,
      providerAssetId,
    },
  });

  return mapHolding(record);
}

export async function updateHolding(id: string, input: unknown) {
  const parsed = holdingInputSchema.parse(input);
  const providerAssetId =
    parsed.assetType === "crypto"
      ? await resolveCryptoProviderId(parsed.symbol, parsed.displayName)
      : null;

  const record = await db.holding.update({
    where: { id },
    data: {
      symbol: parsed.symbol,
      displayName: parsed.displayName,
      assetType: toDbAssetType(parsed.assetType),
      units: parsed.units.toString(),
      providerAssetId,
    },
  });

  return mapHolding(record);
}

export async function deleteHolding(id: string) {
  await db.holding.delete({
    where: { id },
  });

  const holdings = await listHoldings();
  await applyHoldingOrder(holdings.map((holding) => holding.id));
}

async function applyHoldingOrder(ids: string[]) {
  if (ids.length === 0) {
    return;
  }

  await db.$transaction(
    ids.map((id, index) =>
      db.holding.update({
        where: { id },
        data: {
          displayOrder: index,
        },
      }),
    ),
  );
}

export async function reorderHoldings(ids: unknown) {
  const parsed = reorderHoldingsSchema.parse({ ids });
  await applyHoldingOrder(parsed.ids);
}
