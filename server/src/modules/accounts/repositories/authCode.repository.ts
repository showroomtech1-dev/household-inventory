import { IsNull } from "typeorm";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { CodePurpose } from "../dto/account.dto";
import { AuthCode } from "../entities/authCode.entity";

export class AuthCodeRepository extends BaseRepository<AuthCode> {
  static Instance = new AuthCodeRepository();
  private constructor() {
    super(AuthCode);
  }

  /** A new code replaces any earlier one. */
  async issue(data: { userId: string; purpose: CodePurpose; codeHash: string; expiresAt: Date }, tx: Tx): Promise<void> {
    await this.repo(tx).update({ userId: data.userId, purpose: data.purpose, consumedAt: IsNull() }, { consumedAt: new Date() });
    await this.create(data, tx);
  }

  /**
   * Spends one attempt and returns the live code, or null when there is none left to try.
   * A single atomic UPDATE, so parallel guesses can't get past the attempt limit.
   */
  async attempt(userId: string, purpose: CodePurpose, maxAttempts: number): Promise<{ id: string; codeHash: string } | null> {
    const [rows] = (await this.repo().manager.query(
      `UPDATE auth_codes SET attempts = attempts + 1
        WHERE user_id = $1 AND purpose = $2 AND consumed_at IS NULL AND expires_at > now() AND attempts < $3
        RETURNING id, code_hash AS "codeHash"`,
      [userId, purpose, maxAttempts],
    )) as [{ id: string; codeHash: string }[], number];
    return rows[0] ?? null;
  }

  /** False when another request used the code first. */
  async consume(id: string, tx: Tx): Promise<boolean> {
    return (await this.repo(tx).update({ id, consumedAt: IsNull() }, { consumedAt: new Date() })).affected === 1;
  }

  async purgeOld(): Promise<void> {
    await this.sql(`DELETE FROM auth_codes WHERE created_at < now() - interval '2 days'`, []);
  }
}
