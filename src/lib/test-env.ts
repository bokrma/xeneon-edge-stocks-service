import "@testing-library/jest-dom/vitest";

process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/xeneon_stock_tracker?schema=public";
process.env.APP_URL = process.env.APP_URL ?? "http://localhost:3000";
process.env.ADMIN_USERNAME = process.env.ADMIN_USERNAME ?? "admin";
process.env.ADMIN_PASSWORD_HASH =
  process.env.ADMIN_PASSWORD_HASH ??
  "scrypt:72430429f34276d46c829f85c9e0e232:95dc810bca6af32c0ad6ebf9ef9e5cb62534a09f2cfb2d28c2e5211713380df86700417ff7b32c174913c5ed177261ff8f577783b7ef74284baa745177beabec";
process.env.DISPLAY_USERNAME = process.env.DISPLAY_USERNAME ?? "display";
process.env.DISPLAY_PASSWORD_HASH =
  process.env.DISPLAY_PASSWORD_HASH ??
  "scrypt:72430429f34276d46c829f85c9e0e232:95dc810bca6af32c0ad6ebf9ef9e5cb62534a09f2cfb2d28c2e5211713380df86700417ff7b32c174913c5ed177261ff8f577783b7ef74284baa745177beabec";
process.env.SESSION_SECRET =
  process.env.SESSION_SECRET ?? "replace-this-with-a-very-long-local-dev-secret";
process.env.EMBED_ALLOWED_FRAME_ANCESTORS =
  process.env.EMBED_ALLOWED_FRAME_ANCESTORS ?? "*";
process.env.MARKET_DATA_MODE = "mock";
process.env.FX_BASE_CURRENCY = "EUR";
process.env.POLLING_INTERVAL_MS = "60000";
process.env.ALPHA_VANTAGE_API_KEY = "mock";
