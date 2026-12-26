import { IDEMPOTENCY_TTL_HOURS } from "../../../config/constants";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import { IdempotencyKey } from "../entities/idempotencyKey.entity";

export class IdempotencyRepository extends BaseRepository<IdempotencyKey> {
  static Instance = new IdempotencyRepository();
  private constructor() {
    super(IdempotencyKey);
  }
  /** True when this request is the first to use the key. */
  async claim(userId: string, key: string, requestHash: string): Promise<boolean> {
    const rows = await this.sql(`INSERT INTO idempotency_keys (user_id, key, request_hash) VALUES ($1, $2, $3) ON CONFLICT (user_id, key) DO NOTHING RETURNING id`, [userId, key, requestHash]);
    return rows.length === 1;
  }
  find(userId: string, key: string): Promise<Pick<IdempotencyKey, "requestHash" | "statusCode" | "response"> | null> {
    return this.repo().findOne({ where: { userId, key } });
  }
  async complete(userId: string, key: string, statusCode: number, response: unknown): Promise<void> {
    await this.sql(`UPDATE idempotency_keys SET status_code = $3, response = $4 WHERE user_id = $1 AND key = $2`, [userId, key, statusCode, JSON.stringify(response)]);
  }
  async release(userId: string, key: string): Promise<void> {
    await this.repo().delete({ userId, key });
  }
  async purgeOld(): Promise<void> {
    await this.sql(`DELETE FROM idempotency_keys WHERE created_at < now() - make_interval(hours => $1)`, [IDEMPOTENCY_TTL_HOURS]);
  }
}
