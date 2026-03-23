import { beforeEach, describe, expect, it, vi } from "vitest";

const findManyMock = vi.fn();
const deleteMock = vi.fn();
const updateMock = vi.fn();
const transactionMock = vi.fn(async (operations: Promise<unknown>[]) => Promise.all(operations));

vi.mock("@/lib/db", () => ({
  db: {
    holding: {
      findMany: findManyMock,
      delete: deleteMock,
      update: updateMock,
    },
    quoteCache: {
      findMany: vi.fn(),
    },
    fxRate: {
      findMany: vi.fn(),
    },
    $transaction: transactionMock,
  },
}));

vi.mock("@/lib/env", () => ({
  getEnv: () => ({
    POLLING_INTERVAL_MS: 60_000,
    MARKET_DATA_MODE: "mock",
  }),
}));

vi.mock("@/lib/market-data", () => ({
  fetchFxRates: vi.fn(),
  fetchQuotesForHoldings: vi.fn(),
  resolveCryptoProviderId: vi.fn(),
}));

const { deleteHolding, reorderHoldings } = await import("@/lib/portfolio");

describe("portfolio ordering", () => {
  beforeEach(() => {
    findManyMock.mockReset();
    deleteMock.mockReset();
    updateMock.mockReset();
    transactionMock.mockClear();
  });

  it("allows deleting the last holding without triggering reorder validation", async () => {
    deleteMock.mockResolvedValue(undefined);
    findManyMock.mockResolvedValue([]);

    await expect(deleteHolding("holding-1")).resolves.toBeUndefined();

    expect(deleteMock).toHaveBeenCalledWith({
      where: { id: "holding-1" },
    });
    expect(transactionMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("still rejects empty reorder payloads from the API path", async () => {
    await expect(reorderHoldings([])).rejects.toThrow("Too small");
  });
});
