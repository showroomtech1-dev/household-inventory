import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { HouseholdRole } from "../../../config/permissions";
import type { MeDTO, UserRecord } from "../dto/account.dto";
import { User } from "../entities/user.entity";

type StoredMe = Omit<MeDTO, "isAdmin" | "permissions">;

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

  async lock(id: string, tx: Tx): Promise<void> {
    await this.repo(tx).findOne({ where: { id }, select: { id: true }, lock: { mode: "pessimistic_write" } });
  }

  /** The person's sample household, with their row locked so a double tap can't create two. */
  async lockSample(id: string, tx: Tx): Promise<string | null> {
    const row = await this.repo(tx).findOne({ where: { id }, select: { id: true, sampleHouseholdId: true }, lock: { mode: "pessimistic_write" } });
    return row?.sampleHouseholdId ?? null;
  }

  /** The person behind a live session (user_sessions primary key), with their role in the household they are in. */
  async findBySession(sessionId: string): Promise<(UserRecord & { role: HouseholdRole }) | null> {
    const [row] = await this.sql<UserRecord & { role: HouseholdRole }>(
      `SELECT u.id, u.email, u.full_name AS "fullName", u.household_id AS "householdId", u.sample_household_id AS "sampleHouseholdId",
              u.viewing_sample AS "viewingSample", u.time_zone AS "timeZone", u.status, m.role
         FROM user_sessions s JOIN users u ON u.id = s.user_id AND u.deleted_at IS NULL
         JOIN household_members m ON m.user_id = u.id AND m.household_id = u.household_id
        WHERE s.id = $1 AND s.revoked_at IS NULL AND s.expires_at > now()`,
      [sessionId],
    );
    return row ?? null;
  }

  /** Null unless the person is in that household, or it is their own sample. */
  async me(id: string, householdId: string): Promise<StoredMe | null> {
    const [row] = await this.sql<StoredMe>(
      `SELECT u.id, u.email, u.full_name AS "fullName", u.avatar_url AS "avatarUrl", u.time_zone AS "timeZone", u.stale_list_days AS "staleListDays",
              u.password_hash IS NOT NULL AS "hasPassword", u.viewing_sample AS "viewingSample", u.sample_household_id IS NOT NULL AS "hasSample",
              json_build_object('id', h.id, 'name', h.name, 'currency', h.currency) AS household,
              COALESCE(m.role, 'owner') AS role
         FROM users u JOIN households h ON h.id = $2 LEFT JOIN household_members m ON m.user_id = u.id AND m.household_id = h.id
        WHERE u.id = $1 AND u.deleted_at IS NULL AND (m.id IS NOT NULL OR (h.is_sample AND u.sample_household_id = h.id))`,
      [id, householdId],
    );
    return row ?? null;
  }
}
