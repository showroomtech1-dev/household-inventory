import type { PageParams, Paginated } from "../../../shared/pagination/paginate";
import { BaseRepository, likePattern } from "../../../shared/repositories/baseRepository";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import type { AiFeature } from "../domain/features";
import type { CreditAccountDTO, CreditSummaryDTO, CreditTransactionDTO } from "../dto/ai.dto";
import { AiCreditAccount } from "../entities/aiCreditAccount.entity";

interface LedgerRow {
  userId: string;
  type: CreditTransactionDTO["type"];
  amount: number;
  balanceAfter: number;
  feature?: AiFeature;
  note?: string | null;
  actorId?: string;
}
const USED_30_DAYS = `t.type = 'usage' AND t.created_at >= now() - interval '30 days'`;

/** Balances move only through `spend` and `grant`, each with its ledger row in the same transaction. */
export class AiCreditRepository extends BaseRepository<AiCreditAccount> {
  static Instance = new AiCreditRepository();
  private constructor() {
    super(AiCreditAccount);
  }

  async isMetered(): Promise<boolean> {
    const [row] = await this.sql<{ metered: boolean }>(`SELECT metered FROM ai_settings WHERE scope = 'platform'`, []);
    return row?.metered ?? true;
  }
  async setMetered(metered: boolean, actorId: string): Promise<void> {
    await this.sql(`INSERT INTO ai_settings (scope, metered, updated_by_id) VALUES ('platform', $1, $2) ON CONFLICT (scope) DO UPDATE SET metered = $1, updated_by_id = $2, updated_at = now()`, [metered, actorId]);
  }

  async balance(userId: string): Promise<number> {
    const [row] = await this.sql<{ balance: string }>(`SELECT balance FROM ai_credit_accounts WHERE user_id = $1`, [userId]);
    return Number(row?.balance ?? 0);
  }

  private async write(row: LedgerRow, tx: Tx): Promise<void> {
    await this.sql(
      `INSERT INTO ai_credit_transactions (user_id, type, amount, balance_after, feature, note, actor_id) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [row.userId, row.type, row.amount, row.balanceAfter, row.feature ?? null, row.note ?? null, row.actorId ?? null],
      tx,
    );
  }

  /** Takes what was used, or what is left when that is less. Returns what was taken. */
  spend(userId: string, tokens: number, feature: AiFeature): Promise<number> {
    return runInTransaction(async (tx) => {
      const [row] = await this.sql<{ balance: string }>(`SELECT balance FROM ai_credit_accounts WHERE user_id = $1 FOR UPDATE`, [userId], tx);
      const balance = Number(row?.balance ?? 0);
      const taken = Math.min(Math.max(0, Math.round(tokens)), balance);
      if (!taken) return 0;
      await this.sql(`UPDATE ai_credit_accounts SET balance = balance - $2, updated_at = now() WHERE user_id = $1`, [userId, taken], tx);
      await this.write({ userId, type: "usage", amount: -taken, balanceAfter: balance - taken, feature }, tx);
      return taken;
    });
  }

  /** Adds tokens, or takes some back. Null when that would go below zero. */
  grant(userId: string, tokens: number, note: string | null, actorId: string): Promise<number | null> {
    return runInTransaction(async (tx) => {
      await this.sql(`INSERT INTO ai_credit_accounts (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`, [userId], tx);
      const row = await this.repo(tx)
        .createQueryBuilder()
        .update()
        .set({ balance: () => `balance + :tokens::bigint`, updatedAt: () => `now()` })
        .where(`user_id = :userId AND balance + :tokens::bigint >= 0`, { userId, tokens })
        .returning("balance")
        .execute();
      const [updated] = row.raw as { balance: string }[];
      if (!updated) return null;
      await this.write({ userId, type: tokens > 0 ? "grant" : "adjustment", amount: tokens, balanceAfter: Number(updated.balance), note, actorId }, tx);
      return Number(updated.balance);
    });
  }

  history(userId: string, page: PageParams): Promise<Paginated<CreditTransactionDTO>> {
    return this.page(
      `SELECT id, type, amount::float8 AS amount, balance_after::float8 AS "balanceAfter", feature, note, created_at AS "createdAt" FROM ai_credit_transactions WHERE user_id = $1 AND hidden_at IS NULL ORDER BY created_at DESC, id`,
      `SELECT count(*)::int AS n FROM ai_credit_transactions WHERE user_id = $1 AND hidden_at IS NULL`,
      [userId],
      page,
    );
  }
  async countVisible(userId: string): Promise<number> {
    const [row] = await this.sql<{ n: number }>(`SELECT count(*)::int AS n FROM ai_credit_transactions WHERE user_id = $1 AND hidden_at IS NULL`, [userId]);
    return row.n;
  }
  async hideHistory(userId: string): Promise<void> {
    await this.sql(`UPDATE ai_credit_transactions SET hidden_at = now() WHERE user_id = $1 AND hidden_at IS NULL`, [userId]);
  }

  async summary(): Promise<CreditSummaryDTO> {
    const [row] = await this.sql<Omit<CreditSummaryDTO, "metered">>(
      `SELECT coalesce(sum(a.balance), 0)::float8 AS "totalBalance", (count(*) FILTER (WHERE a.balance > 0))::int AS "peopleWithTokens",
              (SELECT coalesce(-sum(t.amount), 0)::float8 FROM ai_credit_transactions t WHERE ${USED_30_DAYS}) AS "usedLast30Days"
         FROM ai_credit_accounts a`,
      [],
    );
    return { metered: await this.isMetered(), ...row };
  }

  accounts(search: string | undefined, page: PageParams): Promise<Paginated<CreditAccountDTO>> {
    const where = `u.deleted_at IS NULL AND u.email_verified_at IS NOT NULL AND ($1::text IS NULL OR u.full_name ILIKE $1 OR u.email ILIKE $1)`;
    return this.page(
      `SELECT u.id AS "userId", u.full_name AS "fullName", u.email, coalesce(a.balance, 0)::float8 AS balance,
              (SELECT coalesce(-sum(t.amount), 0)::float8 FROM ai_credit_transactions t WHERE t.user_id = u.id AND ${USED_30_DAYS}) AS "usedLast30Days"
         FROM users u LEFT JOIN ai_credit_accounts a ON a.user_id = u.id WHERE ${where} ORDER BY u.full_name, u.id`,
      `SELECT count(*)::int AS n FROM users u WHERE ${where}`,
      [search ? likePattern(search) : null],
      page,
    );
  }
  async personExists(userId: string): Promise<boolean> {
    return (await this.sql(`SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL`, [userId])).length > 0;
  }
}
