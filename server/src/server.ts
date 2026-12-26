import { createApp } from "./app";
import { env } from "./config/env";
import { withConnectRetry } from "./infrastructure/database/connect";
import { AppDataSource } from "./infrastructure/database/dataSource";
import { logger } from "./infrastructure/logger/logger";
import { startScheduler } from "./jobs/scheduler";
import { MailerService } from "./shared/services/mailer.service";

async function main(): Promise<void> {
  await withConnectRetry(() => AppDataSource.initialize());
  if (!MailerService.Instance.enabled) logger.warn("Email is not configured: new accounts can't be verified by email");
  if (!env.ai.keysSecret) logger.warn("AI_KEYS_SECRET is not set: AI keys can't be saved, so AI is off");
  const server = createApp().listen(env.port, () => logger.info(`HomeStock API listening on port ${env.port}`));
  const stopJobs = startScheduler();

  const shutdown = () => {
    stopJobs();
    const force = setTimeout(() => process.exit(1), 10_000);
    server.close(() => {
      void AppDataSource.destroy().finally(() => {
        clearTimeout(force);
        process.exit(0);
      });
    });
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

main().catch((err) => {
  logger.fatal({ err }, "startup failed");
  process.exit(1);
});
