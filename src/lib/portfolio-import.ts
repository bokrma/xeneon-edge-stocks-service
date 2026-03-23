import { z } from "zod";

export type PortfolioImportEntry = {
  symbol: string;
  name: string;
  quantity: number;
  assetType: "equity" | "crypto";
};

const CRYPTO_SYMBOLS = new Set([
  "SKL",
  "HBAR",
  "GRT",
  "AMP",
  "XRP",
  "FET",
  "XLM",
  "ADA",
  "GALA",
  "TRX",
  "DOGE",
  "OXT",
  "ONDO",
  "MANA",
  "MIOTA",
  "RENDER",
  "STORJ",
  "ANKR",
  "SAND",
  "CRO",
  "LINK",
  "S",
  "CHZ",
  "ENJ",
  "SOL",
  "APE",
  "ALGO",
  "SHIB",
  "CTSI",
  "BAT",
  "BICO",
  "LRC",
  "1INCH",
  "CRV",
  "SUSHI",
  "CELO",
  "POL",
  "KNC",
  "XTZ",
  "BAND",
  "ETH",
  "DYDX",
  "API3",
  "EOS",
  "UMA",
  "DOT",
  "ENS",
  "BAL",
  "AXS",
  "ATOM",
  "LTC",
  "BTC",
  "COMP",
  "DASH",
  "BNB",
  "QNT",
]);

const portfolioImportSchema = z.array(
  z.object({
    symbol: z.string().trim().min(1).max(20),
    name: z.string().trim().min(1).max(120),
    quantity: z.coerce.number().positive(),
    assetType: z.enum(["equity", "crypto"]).optional(),
  }),
);

export function inferAssetType(symbol: string) {
  return CRYPTO_SYMBOLS.has(symbol.toUpperCase()) ? "crypto" : "equity";
}

export function parsePortfolioImport(raw: unknown): PortfolioImportEntry[] {
  const parsed = portfolioImportSchema.parse(raw);

  return parsed.map((entry) => ({
    symbol: entry.symbol.trim().toUpperCase(),
    name: entry.name.trim(),
    quantity: entry.quantity,
    assetType: entry.assetType ?? inferAssetType(entry.symbol),
  }));
}

export function getPortfolioImportSummary(entries: PortfolioImportEntry[]) {
  return entries.reduce(
    (summary, entry) => {
      if (entry.assetType === "crypto") {
        summary.crypto += 1;
      } else {
        summary.equity += 1;
      }

      return summary;
    },
    { crypto: 0, equity: 0, total: entries.length },
  );
}
