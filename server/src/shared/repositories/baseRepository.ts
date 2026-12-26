import type { DeepPartial, EntityTarget, ObjectLiteral, Repository } from "typeorm";
import type { QueryDeepPartialEntity } from "typeorm/query-builder/QueryPartialEntity";
import { AppDataSource } from "../../infrastructure/database/dataSource";
import { buildMeta, getOffset, type Paginated, type PageParams } from "../pagination/paginate";
import type { Tx } from "./transaction";

/** Backend Guide §8.1. Every method joins the caller's transaction when one is given. */
export abstract class BaseRepository<T extends ObjectLiteral & { id: string }> {
  protected constructor(private readonly entity: EntityTarget<T>) {}

  protected repo(tx?: Tx): Repository<T> {
    return tx ? tx.getRepository(this.entity) : AppDataSource.getRepository(this.entity);
  }

  /** Raw SQL with positional parameters. Remember: raw queries do not filter `deleted_at` by themselves. */
  protected sql<R>(query: string, params: unknown[], tx?: Tx): Promise<R[]> {
    return (tx ?? AppDataSource.manager).query(query, params) as Promise<R[]>;
  }

  create(data: DeepPartial<T>, tx?: Tx): Promise<T> {
    const repo = this.repo(tx);
    return repo.save(repo.create(data));
  }

  createMany(data: DeepPartial<T>[], tx?: Tx): Promise<T[]> {
    const repo = this.repo(tx);
    return data.length ? repo.save(repo.create(data), { chunk: 200 }) : Promise.resolve([]);
  }

  async update(id: string, data: QueryDeepPartialEntity<T>, tx?: Tx): Promise<void> {
    if (Object.values(data).some((v) => v !== undefined)) await this.repo(tx).update(id, data);
  }

  async softDelete(id: string, tx?: Tx): Promise<void> {
    await this.repo(tx).softDelete(id);
  }

  /** Runs `select` for one page and `count` only on page 1. Both share the same parameters. */
  protected async page<R>(select: string, count: string, params: unknown[], { page, limit }: PageParams): Promise<Paginated<R>> {
    const n = params.length;
    const rows = this.sql<R>(`${select} LIMIT $${n + 1} OFFSET $${n + 2}`, [...params, limit, getOffset({ page, limit })]);
    const total = page === 1 ? this.sql<{ n: number }>(count, params) : Promise.resolve([{ n: 0 }]);
    const [data, [t]] = await Promise.all([rows, total]);
    return { data, meta: buildMeta(page, limit, t?.n ?? 0, data.length) };
  }
}

/** Escapes LIKE wildcards in user search input. */
export const likePattern = (term: string) => `%${term.replace(/[\\%_]/g, "\\$&")}%`;
