export type AssetType = "equity" | "crypto";

export type HoldingRecord = {
  id: string;
  symbol: string;
  displayName: string | null;
  assetType: AssetType;
  units: number;
  displayOrder: number;
  providerAssetId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PortfolioRow = {
  id: string;
  symbol: string;
  displayName: string | null;
  assetType: AssetType;
  units: number;
  displayOrder: number;
  price: number | null;
  nativeCurrency: string | null;
  marketValueEur: number | null;
  dayChangeEur: number | null;
  dayChangePercent: number | null;
  quoteSource: string | null;
  lastUpdatedAt: string | null;
  isStale: boolean;
};

export type PortfolioSnapshot = {
  rows: PortfolioRow[];
  totalValueEur: number;
  totalDayChangeEur: number;
  totalDayChangePercent: number | null;
  lastUpdatedAt: string | null;
  staleCount: number;
  missingCount: number;
  refreshIntervalMs: number;
  quoteMode: "live" | "mock";
  baseCurrency: "EUR";
};
