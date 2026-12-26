import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { MeDTO, UserRecord } from "../dto/account.dto";
import { User } from "../entities/user.entity";

export class UserRepository extends BaseRepository<User> {
  static Instance = new UserRepository();
  private constructor() {
    super(User);
  }

  /** Includes the password hash: only for signing in. */
  findForAuth(where: { email: string } | { googleId: string } | { id: string }, tx?: Tx): Promise<UserRecord | null> {
    const qb = this.repo(tx).createQueryBuilder("u").addSelect("u.passwordHash");
    if ("email" in where) qb.where("u.email = :email", where);
    else if ("googleId" in where) qb.where("u.googleId = :googleId", where);
    else qb.where("u.id = :id", where);
    return qb.getOne();
  }

  createUser(data: Partial<UserRecord>, tx: Tx): Promise<UserRecord> {
    return this.create(data, tx);
  }

  updateUser(id: string, data: Partial<UserRecord>, tx?: Tx): Promise<void> {
    return this.update(id, data, tx);
  }

  /** The person's sample household, with their row locked so a double tap can't create two. */
  async lockSample(id: string, tx: Tx): Promise<string | null> {
    const row = await this.repo(tx).findOne({ where: { id }, select: { id: true, sampleHouseholdId: true }, lock: { mode: "pessimistic_write" } });
    return row?.sampleHouseholdId ?? null;
  }

  /** The person behind a live session (user_sessions primary key). */
  async findBySession(sessionId: string): Promise<UserRecord | null> {
    const [row] = await this.sql<UserRecord>(
      `SELECT u.id, u.email, u.full_name AS "fullName", u.household_id AS "householdId", u.sample_household_id AS "sampleHouseholdId",
              u.viewing_sample AS "viewingSample", u.time_zone AS "timeZone", u.status
         FROM user_sessions s JOIN users u ON u.id = s.user_id AND u.deleted_at IS NULL
        WHERE s.id = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`,
      [sessionId],
    );
    return row ?? null;
  }

  async me(id: string, householdId: string): Promise<Omit<MeDTO, "isAdmin"> | null> {
    const [row] = await this.sql<Omit<MeDTO, "isAdmin">>(
      `SELECT u.id, u.email, u.full_name AS "fullName", u.avatar_url AS "avatarUrl", u.time_zone AS "timeZone", u.stale_list_days AS "staleListDays",
              u.password_hash IS NOT NULL AS "hasPassword", u.viewing_sample AS "viewingSample", u.sample_household_id IS NOT NULL AS "hasSample",
              json_build_object('id', h.id, 'name', h.name, 'currency', h.currency) AS household
         FROM users u JOIN households h ON h.id = $2
        WHERE u.id = $1 AND u.deleted_at IS NULL`,
      [id, householdId],
    );
    return row ?? null;
  }
}
