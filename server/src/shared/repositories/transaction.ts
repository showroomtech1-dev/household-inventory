import type { EntityManager } from "typeorm";
import { AppDataSource } from "../../infrastructure/database/dataSource";

/** Opaque transaction handle that services pass down to repositories. */
export type Tx = EntityManager;

export function runInTransaction<T>(work: (tx: Tx) => Promise<T>): Promise<T> {
  return AppDataSource.transaction(work);
}

/** Joins the caller's transaction or opens one. */
export function withTx<T>(tx: Tx | undefined, work: (tx: Tx) => Promise<T>): Promise<T> {
  return tx ? work(tx) : runInTransaction(work);
}
