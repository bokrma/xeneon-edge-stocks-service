import { describe, expect, it } from "vitest";
import { formatCurrency, formatNumber, formatPercent, formatTimestamp } from "@/lib/format";

describe("format helpers", () => {
  it("formats currencies with fallback for null values", () => {
    expect(formatCurrency(1234.56, "EUR")).toContain("€");
    expect(formatCurrency(null, "EUR")).toBe("—");
  });

  it("formats percentages with sign display", () => {
    expect(formatPercent(3.5)).toContain("+");
    expect(formatPercent(-2.1)).toContain("-");
  });

  it("formats plain numbers and timestamps", () => {
    expect(formatNumber(12.34567)).toBe("12.3457");
    expect(formatTimestamp("2026-03-22T00:00:00.000Z")).toContain("2026");
  });
});
