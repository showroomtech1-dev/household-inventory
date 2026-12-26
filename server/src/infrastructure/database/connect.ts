import { logger } from "../logger/logger";

const TRANSIENT = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P03", "53300"]);

/** Retries a connection through a short DNS or network drop-out. Anything else fails at once. */
export async function withConnectRetry<T>(connect: () => Promise<T>, attempts = 6): Promise<T> {
  for (let n = 1; ; n++) {
    try {
      return await connect();
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (n >= attempts || !code || !TRANSIENT.has(code)) throw err;
      logger.warn({ code, attempt: n }, "database not reachable yet, retrying");
      await new Promise((resolve) => setTimeout(resolve, n * 1000));
    }
  }
}
