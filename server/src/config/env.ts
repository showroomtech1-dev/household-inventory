import "dotenv/config";
import { z } from "zod";

/** The ONLY reader of process.env (Backend Guide §29.1). */
const bool = (fallback: boolean) =>
  z
    .string()
    .optional()
    .transform((v) => (v === undefined || v.trim() === "" ? fallback : ["true", "1", "yes"].includes(v.trim().toLowerCase())));
const optional = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(4000),
  API_PREFIX: z.string().default("/api/v1"),
  CLIENT_URL: optional,
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  DB_SCHEMA: z
    .string()
    .regex(/^[a-z_][a-z0-9_]*$/, "DB_SCHEMA must be a plain lower-case identifier")
    .refine((s) => s !== "public", "DB_SCHEMA must not be public: this database is shared")
    .default("household_inventory"),
  DB_SSL: bool(true),
  DATABASE_CA_CERT: optional,
  DB_LOGGING: bool(false),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
  JWT_ACCESS_SECRET: z.string().min(16, "JWT_ACCESS_SECRET must be at least 16 characters"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be at least 16 characters"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("1h"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(15).default(10),
  GOOGLE_CLIENT_ID: optional,
  EMAIL_PROVIDER: z.enum(["none", "nodemailer", "script"]).default("none"),
  EMAIL_FALLBACK: bool(true),
  EMAIL_USER: optional,
  EMAIL_PASSWORD: optional,
  EMAIL_FROM: optional,
  EMAIL_SCRIPT_URL: optional,
  OTP_TTL_MINUTES: z.coerce.number().int().min(1).default(15),
  AI_KEYS_SECRET: optional.refine((s) => s === undefined || s.length >= 32, "AI_KEYS_SECRET must be at least 32 characters"),
  PLATFORM_ADMIN_EMAILS: z.string().default(""),
  AI_REQUEST_TIMEOUT_MS: z.coerce.number().int().min(5_000).max(600_000).default(90_000),
  SCHEDULER_ENABLED: bool(true),
  SCHEDULER_INTERVAL_MINUTES: z.coerce.number().int().min(1).default(60),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment:\n" + parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n"));
  process.exit(1);
}
const e = parsed.data;
const corsOrigins = e.CORS_ORIGINS.split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

export const env = {
  nodeEnv: e.NODE_ENV,
  isProduction: e.NODE_ENV === "production",
  isTest: e.NODE_ENV === "test",
  port: e.PORT,
  apiPrefix: e.API_PREFIX,
  /** Public address of the web app: every link in every email is built from it. */
  clientUrl: (e.CLIENT_URL ?? corsOrigins[0] ?? "http://localhost:5173").replace(/\/$/, ""),
  corsOrigins,
  logLevel: e.LOG_LEVEL,
  db: { url: e.DATABASE_URL, schema: e.DB_SCHEMA, ssl: e.DB_SSL, caCert: e.DATABASE_CA_CERT?.replace(/\\n/g, "\n"), logging: e.DB_LOGGING, poolMax: e.DB_POOL_MAX },
  jwt: { accessSecret: e.JWT_ACCESS_SECRET, refreshSecret: e.JWT_REFRESH_SECRET, accessExpiresIn: e.JWT_ACCESS_EXPIRES_IN, refreshExpiresIn: e.JWT_REFRESH_EXPIRES_IN },
  bcryptRounds: e.BCRYPT_ROUNDS,
  googleClientId: e.GOOGLE_CLIENT_ID,
  email: { provider: e.EMAIL_PROVIDER, fallback: e.EMAIL_FALLBACK, user: e.EMAIL_USER, password: e.EMAIL_PASSWORD, from: e.EMAIL_FROM, scriptUrl: e.EMAIL_SCRIPT_URL },
  otpTtlMinutes: e.OTP_TTL_MINUTES,
  /** Without a secret nothing can be sealed, so keys can't be saved and AI stays off. Everything else works. */
  ai: { keysSecret: e.AI_KEYS_SECRET, requestTimeoutMs: e.AI_REQUEST_TIMEOUT_MS },
  /** The people who run HomeStock: they manage the shared AI keys and everyone's tokens. */
  platformAdminEmails: e.PLATFORM_ADMIN_EMAILS.split(",")
    .map((a) => a.trim().toLowerCase())
    .filter(Boolean),
  scheduler: { enabled: e.SCHEDULER_ENABLED, intervalMinutes: e.SCHEDULER_INTERVAL_MINUTES },
} as const;
