import { IsNull } from "typeorm";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import { UserSession } from "../entities/session.entity";

export class SessionRepository extends BaseRepository<UserSession> {
  static Instance = new SessionRepository();
  private constructor() {
    super(UserSession);
  }

  createSession(data: { id: string; userId: string; tokenId: string; expiresAt: Date }, tx?: Tx): Promise<{ id: string }> {
    return this.create(data, tx);
  }

  lockSession(id: string, tx: Tx): Promise<Pick<UserSession, "id" | "userId" | "tokenId" | "previousTokenId" | "rotatedAt" | "expiresAt" | "revokedAt"> | null> {
    return this.repo(tx).findOne({ where: { id }, lock: { mode: "pessimistic_write" } });
  }

  rotate(id: string, data: { tokenId: string; previousTokenId: string; expiresAt: Date }, tx: Tx): Promise<void> {
    return this.update(id, { ...data, rotatedAt: new Date() }, tx);
  }

  async revoke(id: string, tx?: Tx): Promise<void> {
    await this.repo(tx).update({ id, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async revokeAllForUser(userId: string, tx?: Tx): Promise<void> {
    await this.repo(tx).update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  async purgeOld(): Promise<void> {
    await this.sql(`DELETE FROM user_sessions WHERE expires_at < now() - interval '7 days'`, []);
  }
}
