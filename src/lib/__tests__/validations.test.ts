import { describe, expect, it } from "vitest";
import { holdingInputSchema } from "@/lib/validations";

describe("holding validation", () => {
  it("normalizes uppercase symbols and parses decimal units", () => {
    const parsed = holdingInputSchema.parse({
      symbol: "msft",
      displayName: "Microsoft",
      assetType: "equity",
      units: "3.25",
    });

    expect(parsed.symbol).toBe("MSFT");
    expect(parsed.units).toBe(3.25);
  });

  it("rejects invalid symbols", () => {
    expect(() =>
      holdingInputSchema.parse({
        symbol: "bad symbol",
        assetType: "equity",
        units: "1",
      }),
    ).toThrow();
  });
});
