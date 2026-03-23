import { z } from "zod";

const symbolPattern = /^[A-Z0-9.-]{1,20}$/;

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required."),
  password: z.string().min(1, "Password is required."),
});

export const holdingInputSchema = z.object({
  symbol: z
    .string()
    .trim()
    .toUpperCase()
    .regex(symbolPattern, "Use a valid ticker or crypto symbol."),
  displayName: z
    .string()
    .trim()
    .max(60, "Keep the name under 60 characters.")
    .optional()
    .transform((value) => value || undefined),
  assetType: z.enum(["equity", "crypto"]),
  units: z.coerce
    .number()
    .positive("Units must be greater than zero.")
    .max(1_000_000, "Units are out of supported range."),
});

export const reorderHoldingsSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});
