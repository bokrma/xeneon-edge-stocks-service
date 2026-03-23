import { describe, expect, it } from "vitest";
import { filterAndSortPortfolioRows } from "@/lib/portfolio-view";
import type { PortfolioRow } from "@/lib/types";

const rows: PortfolioRow[] = [
  {
    id: "1",
    symbol: "BTC",
    displayName: "Bitcoin",
    assetType: "crypto",
    units: 0.5,
    displayOrder: 2,
    price: 60000,
    nativeCurrency: "USD",
    marketValueEur: 27600,
    dayChangeEur: 100,
    dayChangePercent: 0.36,
    quoteSource: "CryptoCompare",
    lastUpdatedAt: new Date().toISOString(),
    isStale: false,
  },
  {
    id: "2",
    symbol: "NVDA",
    displayName: "NVIDIA Corporation",
    assetType: "equity",
    units: 10,
    displayOrder: 0,
    price: 170,
    nativeCurrency: "USD",
    marketValueEur: 1564,
    dayChangeEur: -15,
    dayChangePercent: -0.95,
    quoteSource: "Stooq",
    lastUpdatedAt: new Date().toISOString(),
    isStale: false,
  },
  {
    id: "3",
    symbol: "ADA",
    displayName: "Cardano",
    assetType: "crypto",
    units: 1000,
    displayOrder: 1,
    price: 0.25,
    nativeCurrency: "USD",
    marketValueEur: 230,
    dayChangeEur: -8,
    dayChangePercent: -3.2,
    quoteSource: "CryptoCompare",
    lastUpdatedAt: new Date().toISOString(),
    isStale: false,
  },
];

describe("filterAndSortPortfolioRows", () => {
  it("filters by search term and asset type", () => {
    const filtered = filterAndSortPortfolioRows(rows, {
      searchQuery: "bit",
      assetFilter: "crypto",
      sortField: "displayOrder",
      sortDirection: "asc",
    });

    expect(filtered.map((row) => row.symbol)).toEqual(["BTC"]);
  });

  it("sorts by quantity descending", () => {
    const sorted = filterAndSortPortfolioRows(rows, {
      searchQuery: "",
      assetFilter: "all",
      sortField: "units",
      sortDirection: "desc",
    });

    expect(sorted.map((row) => row.symbol)).toEqual(["ADA", "NVDA", "BTC"]);
  });

  it("sorts by name ascending and value descending", () => {
    const byName = filterAndSortPortfolioRows(rows, {
      searchQuery: "",
      assetFilter: "all",
      sortField: "name",
      sortDirection: "asc",
    });
    const byValue = filterAndSortPortfolioRows(rows, {
      searchQuery: "",
      assetFilter: "all",
      sortField: "value",
      sortDirection: "desc",
    });

    expect(byName.map((row) => row.symbol)).toEqual(["BTC", "ADA", "NVDA"]);
    expect(byValue.map((row) => row.symbol)).toEqual(["BTC", "NVDA", "ADA"]);
  });
});
