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
