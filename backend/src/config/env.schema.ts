import { z } from "zod";

export const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  CORS_ORIGIN: z.string().default("*"),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required").optional(),
  OPENFORT_SECRET_KEY: z.string().optional(),
  OPENFORT_PUBLISHABLE_KEY: z.string().optional(),
  SHIELD_PUBLISHABLE_KEY: z.string().optional(),
  SHIELD_SECRET_KEY: z.string().optional(),
  SHIELD_ENCRYPTION_SHARE: z.string().optional(),
  ELECTRONEUM_NETWORK: z.enum(["mainnet", "testnet"]).default("testnet"),
  ELECTRONEUM_RPC_URL: z.string().url().optional().or(z.literal("")),
  GAS_VAULT_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal("")),
  TREASURY_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal("")),
  RELAYER_PRIVATE_KEY: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional().or(z.literal("")),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  INDEXER_SECRET: z.string().optional(),
  TESTNET_USDC_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal("")),
  TESTNET_USDT_ADDRESS: z
    .string()
    .regex(/^0x[a-fA-F0-9]{40}$/)
    .optional()
    .or(z.literal("")),
  GEMINI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("gemini-3.1-flash-lite"),
  AI_FALLBACK_MODEL: z.string().default("gemini-3.5-flash-lite"),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join(", ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}
