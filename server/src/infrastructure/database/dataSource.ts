import "reflect-metadata";
import { types } from "pg";
import { DataSource } from "typeorm";
import { env } from "../../config/env";
import { entities } from "./entities";

// A `date` has no time or zone: keep it as "YYYY-MM-DD" instead of a server-local Date.
types.setTypeParser(1082, (v) => v);

/** `sslmode` in the URL would override the explicit ssl settings below. */
function connectionUrl(): string {
  const url = new URL(env.db.url);
  url.searchParams.delete("sslmode");
  return url.toString();
}

export const AppDataSource = new DataSource({
  type: "postgres",
  url: connectionUrl(),
  schema: env.db.schema,
  // Encrypted always; verified as well when the provider's CA is supplied in DATABASE_CA_CERT.
  ssl: env.db.ssl ? (env.db.caCert ? { ca: env.db.caCert, rejectUnauthorized: true } : { rejectUnauthorized: false }) : false,
  entities,
  migrations: [`${__dirname}/migrations/*.{ts,js}`],
  migrationsTableName: "migrations",
  migrationsTransactionMode: "each",
  synchronize: false,
  logging: env.db.logging,
  uuidExtension: "pgcrypto",
  installExtensions: false,
  extra: {
    max: env.db.poolMax,
    idleTimeoutMillis: 300_000,
    connectionTimeoutMillis: 15_000,
    keepAlive: true,
    // The database is shared. Only our schema is on the path, so an unqualified name can never reach another app's table.
    options: `-c search_path=${env.db.schema}`,
  },
});
