import { describe, expect, it } from "vitest";
import {
  buildCryptoSearchTerms,
  fetchFxRates,
  fetchQuotesForHoldings,
  getCryptoProviderSymbol,
  getEquityProviderConfig,
  resolveCryptoProviderId,
} from "@/lib/market-data";
import type { HoldingRecord } from "@/lib/types";

const holdings: HoldingRecord[] = [
  {
    id: "one",
    symbol: "AAPL",
    displayName: "Apple",
    assetType: "equity",
    units: 2,
    displayOrder: 0,
    providerAssetId: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "two",
    symbol: "BTC",
    displayName: "Bitcoin",
    assetType: "crypto",
    units: 0.25,
    displayOrder: 1,
    providerAssetId: "bitcoin",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

describe("market data in mock mode", () => {
  it("returns deterministic quotes for mixed holdings", async () => {
    const quotes = await fetchQuotesForHoldings(holdings);

    expect(quotes).toHaveLength(2);
    expect(quotes[0]?.currency).toBe("USD");
    expect(quotes[1]?.assetType).toBe("crypto");
  });

  it("resolves crypto ids and fx rates without remote APIs", async () => {
    await expect(resolveCryptoProviderId("ETH", "Ethereum")).resolves.toBe("eth");

    const rates = await fetchFxRates(["EUR", "USD"]);
    expect(rates.find((rate) => rate.currency === "EUR")?.rateToEur).toBe(1);
    expect(rates.find((rate) => rate.currency === "USD")?.rateToEur).toBeGreaterThan(0);
  });

  it("normalizes provider symbols and crypto search terms for tricky holdings", () => {
    expect(getEquityProviderConfig("IFX")).toEqual({
      providerSymbol: "IFX.DE",
      currency: "EUR",
    });
    expect(getEquityProviderConfig("NVDA")).toEqual({
      providerSymbol: "NVDA.US",
      currency: "USD",
    });
    expect(getCryptoProviderSymbol("MIOTA")).toBe("IOTA");
    expect(buildCryptoSearchTerms("SHIB", "Shiba Inu (in millions)")).toEqual([
      "SHIB",
      "Shiba Inu",
      "Shiba Inu (in millions)",
    ]);
  });
});
