import { BaseRepository } from "../../../shared/repositories/baseRepository";
import type { Tx } from "../../../shared/repositories/transaction";
import type { InvitationPreviewDTO, InviteRole, SentInvitationDTO } from "../dto/member.dto";
import { HouseholdInvitation } from "../entities/householdInvitation.entity";

export interface InvitationRecord {
  id: string;
  householdId: string;
  email: string;
  role: InviteRole;
  expiresAt: Date;
}
interface NewInvitation {
  householdId: string;
  email: string;
  role: InviteRole;
  tokenHash: string;
  invitedBy: string;
  expiresAt: Date;
}
const PREVIEW = `SELECT i.id, i.email, h.name AS "householdName", u.full_name AS "invitedBy", i.role, i.expires_at AS "expiresAt"
  FROM household_invitations i JOIN households h ON h.id = i.household_id AND h.deleted_at IS NULL LEFT JOIN users u ON u.id = i.invited_by`;

export class InvitationRepository extends BaseRepository<HouseholdInvitation> {
  static Instance = new InvitationRepository();
  private constructor() {
    super(HouseholdInvitation);
  }

  /** Inviting the same address again replaces the first invitation, and its old link stops working. */
  async save(i: NewInvitation, tx: Tx): Promise<void> {
    await this.sql(
      `INSERT INTO household_invitations (household_id, email, role, token_hash, invited_by, expires_at) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (household_id, email) DO UPDATE SET role = excluded.role, token_hash = excluded.token_hash, invited_by = excluded.invited_by, expires_at = excluded.expires_at, created_at = now()`,
      [i.householdId, i.email, i.role, i.tokenHash, i.invitedBy, i.expiresAt],
      tx,
    );
  }

  find(id: string, tx?: Tx): Promise<InvitationRecord | null> {
    return this.repo(tx).findOne({ where: { id }, select: { id: true, householdId: true, email: true, role: true, expiresAt: true } }) as Promise<InvitationRecord | null>;
  }

  countOthers(householdId: string, email: string, tx: Tx): Promise<number> {
    return this.repo(tx).createQueryBuilder("i").where("i.householdId = :householdId AND i.email <> :email", { householdId, email }).getCount();
  }

  /** UQ_household_invitations_token */
  async byToken(tokenHash: string): Promise<InvitationPreviewDTO | null> {
    const [row] = await this.sql<InvitationPreviewDTO>(`${PREVIEW} WHERE i.token_hash = $1 AND i.expires_at > now()`, [tokenHash]);
    return row ?? null;
  }

  /** IDX_household_invitations_email */
  forEmail(email: string): Promise<InvitationPreviewDTO[]> {
    return this.sql(`${PREVIEW} WHERE i.email = $1 AND i.expires_at > now() ORDER BY i.created_at DESC`, [email]);
  }

  sent(householdId: string): Promise<SentInvitationDTO[]> {
    return this.sql(`SELECT id, email, role, expires_at AS "expiresAt", expires_at <= now() AS expired FROM household_invitations WHERE household_id = $1 ORDER BY created_at DESC, id`, [householdId]);
  }

  async remove(where: { id: string; householdId: string } | { id: string; email: string }, tx?: Tx): Promise<boolean> {
    return (await this.repo(tx).delete(where)).affected === 1;
  }

  /** Long expired and never answered. */
  async purgeOld(): Promise<void> {
    await this.sql(`DELETE FROM household_invitations WHERE expires_at < now() - interval '30 days'`, []);
  }
}
