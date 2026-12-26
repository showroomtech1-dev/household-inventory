import pino from "pino";
import { env } from "../../config/env";

export const logger = pino({
  level: env.isTest ? "silent" : env.logLevel,
  base: { service: "homestock-api" },
  redact: ["req.headers.authorization", "req.headers.cookie", "*.token", "*.password", "*.email", "*.credential", "*.apiKey", "*.refreshToken"],
});
