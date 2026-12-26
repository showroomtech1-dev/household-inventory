import { Client } from "pg";
import { env } from "../../config/env";
import { withConnectRetry } from "./connect";
import { AppDataSource } from "./dataSource";

/** Creates our schema when it is missing, then runs (or reverts) migrations inside it. Nothing outside the schema is touched. */
async function main(): Promise<void> {
  const url = new URL(env.db.url);
  url.searchParams.delete("sslmode");
  const client = await withConnectRetry(async () => {
    const c = new Client({ connectionString: url.toString(), ssl: env.db.ssl ? (env.db.caCert ? { ca: env.db.caCert } : { rejectUnauthorized: false }) : false });
    await c.connect();
    return c;
  });
  await client.query(`CREATE SCHEMA IF NOT EXISTS "${env.db.schema}"`);
  await client.end();

  await withConnectRetry(() => AppDataSource.initialize());
  if (process.argv[2] === "revert") {
    await AppDataSource.undoLastMigration();
    console.log("Reverted the latest migration");
  } else {
    const done = await AppDataSource.runMigrations();
    console.log(done.length ? `Applied: ${done.map((m) => m.name).join(", ")}` : "Nothing to migrate");
  }
  await AppDataSource.destroy();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
