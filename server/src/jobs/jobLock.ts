import { JOB_LOCK_IDS, JOB_LOCK_NAMESPACE } from "../config/constants";
import { AppDataSource } from "../infrastructure/database/dataSource";
import { logger } from "../infrastructure/logger/logger";

/** Runs a job on one instance at a time. A failing job is logged and never stops the others. */
export async function withJobLock<T>(name: keyof typeof JOB_LOCK_IDS, work: () => Promise<T>): Promise<T | null> {
  const key = [JOB_LOCK_NAMESPACE, JOB_LOCK_IDS[name]];
  const runner = AppDataSource.createQueryRunner();
  let locked = false;
  try {
    await runner.connect();
    const rows = (await runner.query("SELECT pg_try_advisory_lock($1, $2) AS locked", key)) as { locked: boolean }[];
    locked = rows[0].locked;
    return locked ? await work() : null;
  } catch (err) {
    logger.error({ err, job: name }, "job failed");
    return null;
  } finally {
    if (locked) await runner.query("SELECT pg_advisory_unlock($1, $2)", key).catch(() => undefined);
    await runner.release().catch(() => undefined);
  }
}
