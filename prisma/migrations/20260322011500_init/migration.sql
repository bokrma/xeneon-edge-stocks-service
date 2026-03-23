-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('EQUITY', 'CRYPTO');

-- CreateTable
CREATE TABLE "Holding" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "displayName" TEXT,
    "assetType" "AssetType" NOT NULL,
    "units" DECIMAL(20,8) NOT NULL,
    "displayOrder" INTEGER NOT NULL,
    "providerAssetId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Holding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteCache" (
    "id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "assetType" "AssetType" NOT NULL,
    "providerAssetId" TEXT,
    "currency" TEXT NOT NULL,
    "price" DECIMAL(20,8) NOT NULL,
    "changeAmount" DECIMAL(20,8) NOT NULL,
    "changePercent" DECIMAL(10,4) NOT NULL,
    "source" TEXT NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuoteCache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FxRate" (
    "id" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "rateToEur" DECIMAL(20,10) NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FxRate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Holding_displayOrder_idx" ON "Holding"("displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Holding_symbol_assetType_key" ON "Holding"("symbol", "assetType");

-- CreateIndex
CREATE INDEX "QuoteCache_fetchedAt_idx" ON "QuoteCache"("fetchedAt");

-- CreateIndex
CREATE UNIQUE INDEX "QuoteCache_symbol_assetType_key" ON "QuoteCache"("symbol", "assetType");

-- CreateIndex
CREATE UNIQUE INDEX "FxRate_currency_key" ON "FxRate"("currency");

