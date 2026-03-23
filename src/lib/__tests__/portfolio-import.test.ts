import { describe, expect, it } from "vitest";
import {
  getPortfolioImportSummary,
  inferAssetType,
  parsePortfolioImport,
} from "@/lib/portfolio-import";

describe("portfolio import helpers", () => {
  it("infers asset types when they are omitted", () => {
    const entries = parsePortfolioImport([
      { symbol: "btc", name: "Bitcoin", quantity: 0.5 },
      { symbol: "nvda", name: "NVIDIA Corporation", quantity: 10 },
    ]);

    expect(entries).toEqual([
      {
        symbol: "BTC",
        name: "Bitcoin",
        quantity: 0.5,
        assetType: "crypto",
      },
      {
        symbol: "NVDA",
        name: "NVIDIA Corporation",
        quantity: 10,
        assetType: "equity",
      },
    ]);
  });

  it("summarizes imported entries", () => {
    const summary = getPortfolioImportSummary([
      { symbol: "BTC", name: "Bitcoin", quantity: 0.5, assetType: "crypto" },
      { symbol: "NVDA", name: "NVIDIA Corporation", quantity: 10, assetType: "equity" },
      { symbol: "ETH", name: "Ethereum", quantity: 1, assetType: "crypto" },
    ]);

    expect(summary).toEqual({
      crypto: 2,
      equity: 1,
      total: 3,
    });
  });

  it("keeps explicit asset types when supplied", () => {
    expect(inferAssetType("BTC")).toBe("crypto");
    expect(inferAssetType("MSFT")).toBe("equity");
  });
});
