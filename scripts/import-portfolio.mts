import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { AssetType } from "../src/generated/prisma/enums.ts";
import {
  getPortfolioImportSummary,
  parsePortfolioImport,
} from "../src/lib/portfolio-import.ts";

const db = new PrismaClient();

function toDbAssetType(assetType: "equity" | "crypto") {
  return assetType === "crypto" ? AssetType.CRYPTO : AssetType.EQUITY;
}

async function main() {
  const importFile = process.argv[2];

  if (!importFile) {
    console.error(
      "Usage: npm run import:portfolio -- portfolio-imports/my-portfolio.json",
    );
    process.exitCode = 1;
    return;
  }

  const existingHoldingsCount = await db.holding.count();

  if (existingHoldingsCount > 0) {
    console.error(
      `Import aborted because ${existingHoldingsCount} holding(s) already exist. Start with an empty database or clear the holdings first.`,
    );
    process.exitCode = 1;
    return;
  }

  const resolvedPath = path.resolve(importFile);
  const fileContents = await readFile(resolvedPath, "utf8");
  const importedEntries = parsePortfolioImport(JSON.parse(fileContents));
  const summary = getPortfolioImportSummary(importedEntries);

  console.log(
    `Importing ${summary.total} holdings from ${resolvedPath} (${summary.crypto} crypto, ${summary.equity} stocks).`,
  );

  await db.holding.createMany({
    data: importedEntries.map((entry, index) => ({
      symbol: entry.symbol,
      displayName: entry.name,
      assetType: toDbAssetType(entry.assetType),
      units: entry.quantity.toString(),
      displayOrder: index,
      providerAssetId: null,
    })),
  });

  console.log("Portfolio import completed.");
}

main()
  .catch((error) => {
    console.error("Portfolio import failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
