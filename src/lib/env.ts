import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  APP_URL: z.url().default("http://localhost:3000"),
  ADMIN_USERNAME: z.string().min(1),
  ADMIN_PASSWORD_HASH: z.string().min(1),
  DISPLAY_USERNAME: z.string().min(1),
  DISPLAY_PASSWORD_HASH: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  EMBED_ALLOWED_FRAME_ANCESTORS: z.string().min(1).default("*"),
  ALPHA_VANTAGE_API_KEY: z.string().optional(),
  MARKET_DATA_MODE: z.enum(["live", "mock"]).default("live"),
  POLLING_INTERVAL_MS: z.coerce.number().int().min(10000).max(300000).default(60000),
  FX_BASE_CURRENCY: z.literal("EUR").default("EUR"),
});

type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    APP_URL: process.env.APP_URL,
    ADMIN_USERNAME: process.env.ADMIN_USERNAME,
    ADMIN_PASSWORD_HASH: process.env.ADMIN_PASSWORD_HASH,
    DISPLAY_USERNAME: process.env.DISPLAY_USERNAME,
    DISPLAY_PASSWORD_HASH: process.env.DISPLAY_PASSWORD_HASH,
    SESSION_SECRET: process.env.SESSION_SECRET,
    EMBED_ALLOWED_FRAME_ANCESTORS: process.env.EMBED_ALLOWED_FRAME_ANCESTORS,
    ALPHA_VANTAGE_API_KEY: process.env.ALPHA_VANTAGE_API_KEY,
    MARKET_DATA_MODE: process.env.MARKET_DATA_MODE,
    POLLING_INTERVAL_MS: process.env.POLLING_INTERVAL_MS,
    FX_BASE_CURRENCY: process.env.FX_BASE_CURRENCY,
  });

  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${parsed.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("; ")}`,
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}
