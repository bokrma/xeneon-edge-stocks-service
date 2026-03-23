import type { AssetType, PortfolioRow } from "@/lib/types";

export type PortfolioAssetFilter = "all" | AssetType;
export type PortfolioSortField = "displayOrder" | "name" | "units" | "value";
export type PortfolioSortDirection = "asc" | "desc";

export type PortfolioViewOptions = {
  searchQuery: string;
  assetFilter: PortfolioAssetFilter;
  sortField: PortfolioSortField;
  sortDirection: PortfolioSortDirection;
};

function normalizeText(value: string) {
  return value.trim().toLowerCase();
}

function getRowName(row: PortfolioRow) {
  return normalizeText(row.displayName ?? row.symbol);
}

function compareNullableNumbers(left: number | null, right: number | null) {
  if (left === null && right === null) {
    return 0;
  }

  if (left === null) {
    return 1;
  }

  if (right === null) {
    return -1;
  }

  return left - right;
}

export function filterAndSortPortfolioRows(
  rows: PortfolioRow[],
  options: PortfolioViewOptions,
) {
  const normalizedSearch = normalizeText(options.searchQuery);
  const filteredRows = rows.filter((row) => {
    if (options.assetFilter !== "all" && row.assetType !== options.assetFilter) {
      return false;
    }

    if (!normalizedSearch) {
      return true;
    }

    const haystack = `${row.symbol} ${row.displayName ?? ""}`.toLowerCase();
    return haystack.includes(normalizedSearch);
  });

  return [...filteredRows].sort((left, right) => {
    let comparison = 0;

    switch (options.sortField) {
      case "name":
        comparison =
          getRowName(left).localeCompare(getRowName(right)) ||
          left.symbol.localeCompare(right.symbol);
        break;
      case "units":
        comparison = left.units - right.units;
        break;
      case "value":
        comparison = compareNullableNumbers(left.marketValueEur, right.marketValueEur);
        break;
      case "displayOrder":
      default:
        comparison = left.displayOrder - right.displayOrder;
        break;
    }

    if (comparison === 0) {
      comparison = left.displayOrder - right.displayOrder;
    }

    return options.sortDirection === "asc" ? comparison : comparison * -1;
  });
}
