import { XMLParser } from "fast-xml-parser";
import { getEnv } from "@/lib/env";
import type { AssetType, HoldingRecord } from "@/lib/types";

export type QuoteResult = {
  symbol: string;
  assetType: AssetType;
  providerAssetId: string | null;
  currency: string;
  price: number;
  changeAmount: number;
  changePercent: number;
  source: string;
  fetchedAt: Date;
};

export type FxRateResult = {
  currency: string;
  rateToEur: number;
  fetchedAt: Date;
};

type CoinGeckoSearchResponse = {
  coins?: Array<{
    id: string;
    symbol: string;
    name: string;
  }>;
};

type CoinGeckoCoinListEntry = {
  id: string;
  symbol: string;
  name: string;
};

type CryptoComparePriceResponse = {
  RAW?: Record<
    string,
    {
      USD?: {
        PRICE?: number;
        CHANGE24HOUR?: number;
        CHANGEPCT24HOUR?: number;
      };
    }
  >;
};

type EquityProviderConfig = {
  providerSymbol: string;
  currency: "USD" | "EUR";
};

const EQUITY_SYMBOL_OVERRIDES: Record<string, EquityProviderConfig> = {
  IFX: {
    providerSymbol: "IFX.DE",
    currency: "EUR",
  },
  RHM: {
    providerSymbol: "RHM.DE",
    currency: "EUR",
  },
};

const CRYPTO_PROVIDER_ID_OVERRIDES: Record<string, string> = {
  EOS: "vaulta",
  POL: "polygon-ecosystem-token",
  S: "sonic-3",
};

const CRYPTO_SYMBOL_OVERRIDES: Record<string, string> = {
  MIOTA: "IOTA",
};

const COINGECKO_COIN_LIST_CACHE_MS = 12 * 60 * 60 * 1000;

const globalCoinListCache = globalThis as typeof globalThis & {
  coinGeckoCoinList?: {
    fetchedAt: number;
    coins: CoinGeckoCoinListEntry[];
  };
};

function buildProviderHeaders() {
  return {
    "User-Agent": "xeneon-edge-stock-tracker/1.0",
    Accept: "application/json, text/plain, */*",
  };
}

function parseNumber(value: unknown, fallback = 0) {
  const numberValue =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseFloat(value)
        : Number.NaN;

  return Number.isFinite(numberValue) ? numberValue : fallback;
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeCryptoDisplayName(displayName?: string | null) {
  if (!displayName) {
    return "";
  }

  return normalizeWhitespace(
    displayName
      .replace(/\([^)]*\)/g, " ")
      .replace(/\bin millions\b/gi, " ")
      .replace(/[.:]/g, " ")
      .replace(/\s+\/\s+/g, " ")
      .replace(/\s+-\s+/g, " "),
  );
}

export function buildCryptoSearchTerms(symbol: string, displayName?: string | null) {
  const normalizedSymbol = symbol.trim().toUpperCase();
  const sanitizedName = sanitizeCryptoDisplayName(displayName);
  const rawName = displayName ? normalizeWhitespace(displayName) : "";
  const terms = new Set<string>([normalizedSymbol]);

  if (sanitizedName && sanitizedName.toUpperCase() !== normalizedSymbol) {
    terms.add(sanitizedName);
  }

  if (rawName && rawName !== sanitizedName && rawName.toUpperCase() !== normalizedSymbol) {
    terms.add(rawName);
  }

  return [...terms];
}

export function getCryptoProviderSymbol(symbol: string) {
  const normalizedSymbol = symbol.trim().toUpperCase();
  return CRYPTO_SYMBOL_OVERRIDES[normalizedSymbol] ?? normalizedSymbol;
}

function pickCoinGeckoMatch(
  payload: CoinGeckoSearchResponse,
  symbol: string,
  displayName?: string | null,
) {
  const normalizedSymbol = symbol.trim().toUpperCase();
  const sanitizedName = sanitizeCryptoDisplayName(displayName).toLowerCase();
  const rawName = displayName ? normalizeWhitespace(displayName).toLowerCase() : "";
  const exactSymbol = payload.coins?.find(
    (coin) => coin.symbol.toUpperCase() === normalizedSymbol,
  );
  const exactSanitizedName = sanitizedName
    ? payload.coins?.find((coin) => coin.name.toLowerCase() === sanitizedName)
    : undefined;
  const exactRawName = rawName
    ? payload.coins?.find((coin) => coin.name.toLowerCase() === rawName)
    : undefined;

  return exactSymbol ?? exactSanitizedName ?? exactRawName ?? payload.coins?.[0] ?? null;
}

async function searchCoinGecko(query: string) {
  const encodedQuery = encodeURIComponent(query);
  const response = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodedQuery}`, {
    cache: "no-store",
    headers: buildProviderHeaders(),
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as CoinGeckoSearchResponse;
}

async function fetchCoinGeckoCoinList() {
  const cached = globalCoinListCache.coinGeckoCoinList;
  if (cached && Date.now() - cached.fetchedAt < COINGECKO_COIN_LIST_CACHE_MS) {
    return cached.coins;
  }

  const response = await fetch(
    "https://api.coingecko.com/api/v3/coins/list?include_platform=false",
    {
      cache: "no-store",
      headers: buildProviderHeaders(),
    },
  );

  if (!response.ok) {
    return null;
  }

  const coins = (await response.json()) as CoinGeckoCoinListEntry[];
  globalCoinListCache.coinGeckoCoinList = {
    fetchedAt: Date.now(),
    coins,
  };

  return coins;
}

function findCoinGeckoCoinInList(
  coins: CoinGeckoCoinListEntry[],
  symbol: string,
  displayName?: string | null,
) {
  const normalizedSymbol = symbol.trim().toUpperCase();
  const sanitizedName = sanitizeCryptoDisplayName(displayName).toLowerCase();
  const rawName = displayName ? normalizeWhitespace(displayName).toLowerCase() : "";
  const exactSymbolMatches = coins.filter(
    (coin) => coin.symbol.toUpperCase() === normalizedSymbol,
  );
  const exactNameMatch = sanitizedName
    ? exactSymbolMatches.find((coin) => coin.name.toLowerCase() === sanitizedName) ??
      coins.find((coin) => coin.name.toLowerCase() === sanitizedName)
    : undefined;
  const rawNameMatch = rawName
    ? exactSymbolMatches.find((coin) => coin.name.toLowerCase() === rawName) ??
      coins.find((coin) => coin.name.toLowerCase() === rawName)
    : undefined;

  if (exactNameMatch) {
    return exactNameMatch;
  }

  if (rawNameMatch) {
    return rawNameMatch;
  }

  if (exactSymbolMatches.length === 1) {
    return exactSymbolMatches[0];
  }

  return exactSymbolMatches[0] ?? null;
}

function getMockQuote(holding: HoldingRecord): QuoteResult {
  const seed = holding.symbol.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  const priceBase = holding.assetType === "crypto" ? 150 + seed * 1.75 : 35 + seed * 0.4;
  const changePercent = ((seed % 13) - 6) * 0.65;
  const previousPrice = priceBase / (1 + changePercent / 100);
  const changeAmount = priceBase - previousPrice;

  return {
    symbol: holding.symbol,
    assetType: holding.assetType,
    providerAssetId: holding.providerAssetId,
    currency: "USD",
    price: Number(priceBase.toFixed(2)),
    changeAmount: Number(changeAmount.toFixed(2)),
    changePercent: Number(changePercent.toFixed(2)),
    source: "Mock Market Feed",
    fetchedAt: new Date(),
  };
}

export async function resolveCryptoProviderId(symbol: string, displayName?: string | null) {
  if (getEnv().MARKET_DATA_MODE === "mock") {
    return symbol.toLowerCase();
  }

  const normalizedSymbol = symbol.trim().toUpperCase();
  const override = CRYPTO_PROVIDER_ID_OVERRIDES[normalizedSymbol];
  if (override) {
    return override;
  }

  const coinList = await fetchCoinGeckoCoinList();
  const listMatch = coinList
    ? findCoinGeckoCoinInList(coinList, normalizedSymbol, displayName)
    : null;
  if (listMatch) {
    return listMatch.id;
  }

  for (const query of buildCryptoSearchTerms(normalizedSymbol, displayName)) {
    try {
      const payload = await searchCoinGecko(query);
      const bestMatch = payload ? pickCoinGeckoMatch(payload, normalizedSymbol, displayName) : null;

      if (bestMatch) {
        return bestMatch.id;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function getEquityProviderConfig(symbol: string): EquityProviderConfig {
  const normalizedSymbol = symbol.trim().toUpperCase();
  const override = EQUITY_SYMBOL_OVERRIDES[normalizedSymbol];

  if (override) {
    return override;
  }

  if (normalizedSymbol.endsWith(".DE")) {
    return {
      providerSymbol: normalizedSymbol,
      currency: "EUR",
    };
  }

  return {
    providerSymbol: normalizedSymbol.endsWith(".US") ? normalizedSymbol : `${normalizedSymbol}.US`,
    currency: "USD",
  };
}

async function fetchStooqPreviousClose(providerSymbol: string) {
  const url = new URL("https://stooq.com/q/d/l/");
  url.searchParams.set("s", providerSymbol.toLowerCase());
  url.searchParams.set("i", "d");

  const response = await fetch(url, {
    cache: "no-store",
    headers: buildProviderHeaders(),
  });

  if (!response.ok) {
    return null;
  }

  const csv = await response.text();
  const rows = csv
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter((row) => /^\d{4}-\d{2}-\d{2},/.test(row));

  if (rows.length < 2) {
    return null;
  }

  const previousRow = rows.at(-2)?.split(",");
  return previousRow ? parseNumber(previousRow[4], Number.NaN) : null;
}

async function fetchStooqEquityQuote(holding: HoldingRecord) {
  const { providerSymbol, currency } = getEquityProviderConfig(holding.symbol);
  const url = new URL("https://stooq.com/q/l/");
  url.searchParams.set("s", providerSymbol.toLowerCase());
  url.searchParams.set("f", "sd2t2ohlcvn");
  url.searchParams.set("e", "csv");

  const response = await fetch(url, {
    cache: "no-store",
    headers: buildProviderHeaders(),
  });

  if (!response.ok) {
    throw new Error(`Stooq failed with status ${response.status}.`);
  }

  const csv = (await response.text()).trim();
  const fields = csv.split(",");
  const price = parseNumber(fields[6], Number.NaN);

  if (!Number.isFinite(price)) {
    throw new Error(`No equity quote available for ${holding.symbol}.`);
  }

  const previousClose = await fetchStooqPreviousClose(providerSymbol);
  const changeAmount =
    previousClose && Number.isFinite(previousClose)
      ? Number((price - previousClose).toFixed(4))
      : 0;
  const changePercent =
    previousClose && previousClose > 0
      ? Number((((price - previousClose) / previousClose) * 100).toFixed(4))
      : 0;

  return {
    symbol: holding.symbol,
    assetType: "equity" as const,
    providerAssetId: null,
    currency,
    price,
    changeAmount,
    changePercent,
    source: "Stooq",
    fetchedAt: new Date(),
  };
}

async function fetchAlphaVantageEquityQuote(holding: HoldingRecord) {
  const env = getEnv();

  if (!env.ALPHA_VANTAGE_API_KEY) {
    return null;
  }

  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", "GLOBAL_QUOTE");
  url.searchParams.set("symbol", holding.symbol);
  url.searchParams.set("apikey", env.ALPHA_VANTAGE_API_KEY);

  const response = await fetch(url, {
    cache: "no-store",
    headers: buildProviderHeaders(),
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as {
    Note?: string;
    Information?: string;
    "Global Quote"?: Record<string, string>;
  };
  const quote = payload["Global Quote"];

  if (payload.Note || payload.Information || !quote || !quote["05. price"]) {
    return null;
  }

  return {
    symbol: holding.symbol,
    assetType: "equity" as const,
    providerAssetId: null,
    currency: "USD",
    price: parseNumber(quote["05. price"]),
    changeAmount: parseNumber(quote["09. change"]),
    changePercent: parseNumber(String(quote["10. change percent"] ?? "").replace("%", "")),
    source: "Alpha Vantage",
    fetchedAt: new Date(),
  };
}

async function fetchEquityQuote(holding: HoldingRecord) {
  try {
    return await fetchStooqEquityQuote(holding);
  } catch {
    const fallbackQuote = await fetchAlphaVantageEquityQuote(holding);
    if (fallbackQuote) {
      return fallbackQuote;
    }

    throw new Error(`No equity quote available for ${holding.symbol}.`);
  }
}

async function fetchCryptoQuotes(holdings: HoldingRecord[]) {
  if (holdings.length === 0) {
    return [] satisfies QuoteResult[];
  }

  const env = getEnv();

  if (env.MARKET_DATA_MODE === "mock") {
    return holdings.map(getMockQuote);
  }

  const requestedSymbols = [
    ...new Set(holdings.map((holding) => getCryptoProviderSymbol(holding.symbol))),
  ];
  const symbolChunks: string[][] = [];

  for (let index = 0; index < requestedSymbols.length; index += 25) {
    symbolChunks.push(requestedSymbols.slice(index, index + 25));
  }

  const rawQuoteMap = new Map<
    string,
    {
      PRICE?: number;
      CHANGE24HOUR?: number;
      CHANGEPCT24HOUR?: number;
    }
  >();

  for (const chunk of symbolChunks) {
    const url = new URL("https://min-api.cryptocompare.com/data/pricemultifull");
    url.searchParams.set("fsyms", chunk.join(","));
    url.searchParams.set("tsyms", "USD");

    const response = await fetch(url, {
      cache: "no-store",
      headers: buildProviderHeaders(),
    });

    if (!response.ok) {
      continue;
    }

    const payload = (await response.json()) as CryptoComparePriceResponse;
    for (const [symbol, currencies] of Object.entries(payload.RAW ?? {})) {
      if (currencies.USD) {
        rawQuoteMap.set(symbol.toUpperCase(), currencies.USD);
      }
    }
  }

  const resolvedHoldings = await Promise.allSettled(
    holdings.map(async (holding) => ({
      holding,
      providerAssetId:
        holding.providerAssetId ??
        (await resolveCryptoProviderId(holding.symbol, holding.displayName)),
      quoteSymbol: getCryptoProviderSymbol(holding.symbol),
    })),
  );
  const quoteInputs = resolvedHoldings.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );

  if (quoteInputs.length === 0) {
    return [] satisfies QuoteResult[];
  }

  return quoteInputs.flatMap(({ holding, providerAssetId, quoteSymbol }) => {
    const quote = rawQuoteMap.get(quoteSymbol);

    if (!quote || typeof quote.PRICE !== "number") {
      return [];
    }

    return [
      {
        symbol: holding.symbol,
        assetType: "crypto" as const,
        providerAssetId,
        currency: "USD",
        price: parseNumber(quote.PRICE),
        changeAmount: Number(parseNumber(quote.CHANGE24HOUR).toFixed(4)),
        changePercent: Number(parseNumber(quote.CHANGEPCT24HOUR).toFixed(4)),
        source: "CryptoCompare",
        fetchedAt: new Date(),
      },
    ];
  });
}

export async function fetchQuotesForHoldings(holdings: HoldingRecord[]) {
  if (holdings.length === 0) {
    return [] satisfies QuoteResult[];
  }

  if (getEnv().MARKET_DATA_MODE === "mock") {
    return holdings.map(getMockQuote);
  }

  const equityHoldings = holdings.filter((holding) => holding.assetType === "equity");
  const cryptoHoldings = holdings.filter((holding) => holding.assetType === "crypto");
  const equityResults = await Promise.allSettled(equityHoldings.map(fetchEquityQuote));
  const quotes: QuoteResult[] = equityResults.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );

  quotes.push(...(await fetchCryptoQuotes(cryptoHoldings)));

  return quotes;
}

export async function fetchFxRates(currencies: string[]): Promise<FxRateResult[]> {
  const uniqueCurrencies = [...new Set(currencies.map((currency) => currency.toUpperCase()))];

  if (uniqueCurrencies.length === 0) {
    return [];
  }

  if (getEnv().MARKET_DATA_MODE === "mock") {
    return uniqueCurrencies.map((currency) => ({
      currency,
      rateToEur: currency === "EUR" ? 1 : currency === "USD" ? 0.92 : 1,
      fetchedAt: new Date(),
    }));
  }

  const response = await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml", {
    cache: "no-store",
    headers: {
      Accept: "application/xml,text/xml;q=0.9,*/*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`ECB FX feed failed with status ${response.status}.`);
  }

  const rawXml = await response.text();
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "",
  });
  const parsed = parser.parse(rawXml) as {
    "gesmes:Envelope"?: {
      Cube?: {
        Cube?: {
          Cube?: Array<{
            currency: string;
            rate: string;
          }>;
        };
      };
    };
  };

  const cubeEntries = parsed["gesmes:Envelope"]?.Cube?.Cube?.Cube ?? [];
  const rateMap = new Map<string, number>();
  rateMap.set("EUR", 1);

  for (const entry of cubeEntries) {
    const rawRate = parseNumber(entry.rate);
    if (rawRate > 0) {
      rateMap.set(entry.currency.toUpperCase(), 1 / rawRate);
    }
  }

  return uniqueCurrencies.map((currency) => ({
    currency,
    rateToEur: rateMap.get(currency) ?? 1,
    fetchedAt: new Date(),
  }));
}
