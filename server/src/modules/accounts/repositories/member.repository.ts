import type { HouseholdRole } from "../../../config/permissions";
import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { MemberDTO, MyHouseholdDTO } from "../dto/member.dto";
import { HouseholdMember } from "../entities/householdMember.entity";

export class MemberRepository extends BaseRepository<HouseholdMember> {
  static Instance = new MemberRepository();
  private constructor() {
    super(HouseholdMember);
  }

  /** Every change to who is in a household takes this lock first, so two at once can't leave it without an owner. */
  async lockHousehold(householdId: string, tx: Tx): Promise<boolean> {
    return (await this.sql(`SELECT id FROM households WHERE id = $1 AND deleted_at IS NULL AND NOT is_sample FOR UPDATE`, [householdId], tx)).length > 0;
  }

  async add(data: { householdId: string; userId: string; role: HouseholdRole }, tx: Tx): Promise<void> {
    await this.create(data, tx);
  }

  async roleOf(userId: string, householdId: string, tx?: Tx): Promise<HouseholdRole | null> {
    const row = await this.repo(tx).findOne({ where: { userId, householdId }, select: { id: true, role: true } });
    return (row?.role as HouseholdRole | undefined) ?? null;
  }

  owners(householdId: string, tx: Tx): Promise<number> {
    return this.repo(tx).count({ where: { householdId, role: "owner" } });
  }

  count(householdId: string, tx: Tx): Promise<number> {
    return this.repo(tx).count({ where: { householdId } });
  }

  async setRole(userId: string, householdId: string, role: HouseholdRole, tx: Tx): Promise<void> {
    await this.repo(tx).update({ userId, householdId }, { role });
  }

  async leave(userId: string, householdId: string, tx: Tx): Promise<void> {
    await this.repo(tx).delete({ userId, householdId });
  }

  /** IDX on household_id. Owners first, then whoever joined earliest. */
  list(householdId: string): Promise<(Omit<MemberDTO, "email"> & { email: string })[]> {
    return this.sql(
      `SELECT u.id AS "userId", u.full_name AS "fullName", u.avatar_url AS "avatarUrl", u.email, m.role, m.created_at AS "joinedAt"
         FROM household_members m JOIN users u ON u.id = m.user_id AND u.deleted_at IS NULL
        WHERE m.household_id = $1 ORDER BY array_position(ARRAY['owner','manager','helper']::varchar[], m.role), m.created_at, u.id`,
      [householdId],
    );
  }

  /** UQ_household_members_person. The one they own comes first, so it is also where they land when they leave another. */
  households(userId: string, tx?: Tx): Promise<Omit<MyHouseholdDTO, "current">[]> {
    return this.sql(
      `SELECT h.id, h.name, m.role FROM household_members m JOIN households h ON h.id = m.household_id AND h.deleted_at IS NULL
        WHERE m.user_id = $1 ORDER BY (m.role = 'owner') DESC, m.created_at, h.id`,
      [userId],
      tx,
    );
  }
}
