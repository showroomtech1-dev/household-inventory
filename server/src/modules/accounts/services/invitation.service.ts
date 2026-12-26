import { createHash, randomBytes } from "node:crypto";
import { HOUSEHOLD } from "../../../config/constants";
import { env } from "../../../config/env";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { MailerService } from "../../../shared/services/mailer.service";
import { invitationEmail } from "../domain/invitationEmail";
import type { MeDTO } from "../dto/account.dto";
import type { InvitationPreviewDTO, InvitedDTO } from "../dto/member.dto";
import { InvitationRepository } from "../repositories/invitation.repository";
import { MemberRepository } from "../repositories/member.repository";
import { UserRepository } from "../repositories/user.repository";
import type { InviteInput } from "../validators/member.schema";
import { AccountService } from "./account.service";
import { MemberService, realHousehold } from "./member.service";
import { SessionService } from "./session.service";

const GONE = "This invitation can't be used any more. It may have expired, been cancelled, or already been answered.";
const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Inviting by email, and answering an invitation. */
export class InvitationService {
  static Instance = new InvitationService();
  private constructor(
    private readonly invitations = InvitationRepository.Instance,
    private readonly members = MemberRepository.Instance,
    private readonly people = MemberService.Instance,
    private readonly users = UserRepository.Instance,
    private readonly account = AccountService.Instance,
    private readonly sessions = SessionService.Instance,
    private readonly mailer = MailerService.Instance,
  ) {}

  invite(actor: Actor, input: InviteInput): Promise<InvitedDTO> {
    return this.issue(actor, async () => input);
  }

  /** A new link and another seven days. The old link stops working. */
  resend(actor: Actor, id: string): Promise<InvitedDTO> {
    return this.issue(actor, async (householdId, tx) => {
      const found = await this.invitations.find(id, tx);
      if (found?.householdId !== householdId) throw AppError.notFound(GONE);
      return found;
    });
  }

  async cancel(actor: Actor, id: string): Promise<void> {
    await this.invitations.remove({ id, householdId: realHousehold(actor) });
  }

  async preview(token: string): Promise<InvitationPreviewDTO> {
    const found = await this.invitations.byToken(hash(token));
    if (!found) throw AppError.notFound(GONE);
    return found;
  }

  /** Only the invited address can accept, whoever holds the link. Their own household is kept and they can switch back to it. */
  async accept(actor: Actor, id: string): Promise<MeDTO> {
    const householdId = await runInTransaction(async (tx) => {
      const first = await this.invitations.find(id, tx);
      if (!first || !(await this.members.lockHousehold(first.householdId, tx))) throw AppError.notFound(GONE);
      // Read again under the lock: it may have been cancelled or answered while waiting.
      const invitation = await this.invitations.find(id, tx);
      if (!invitation || invitation.expiresAt < new Date()) throw AppError.notFound(GONE);
      if (invitation.email !== actor.email) throw AppError.forbidden("This invitation is for a different email address");
      const already = await this.members.roleOf(actor.id, invitation.householdId, tx);
      if (!already) await this.members.add({ householdId: invitation.householdId, userId: actor.id, role: invitation.role }, tx);
      await this.users.updateUser(actor.id, { householdId: invitation.householdId, viewingSample: false }, tx);
      await this.invitations.remove({ id, email: actor.email }, tx);
      return invitation.householdId;
    });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, householdId);
  }

  async decline(actor: Actor, id: string): Promise<void> {
    await this.invitations.remove({ id, email: actor.email });
  }

  private async issue(actor: Actor, who: (householdId: string, tx: Tx) => Promise<InviteInput>): Promise<InvitedDTO> {
    const token = randomBytes(32).toString("base64url");
    const { email, role, householdId } = await runInTransaction(async (tx) => {
      const id = await this.people.asOwner(actor, tx);
      const { email, role } = await who(id, tx);
      const existing = await this.users.findForAuth({ email }, tx);
      if (existing && (await this.members.roleOf(existing.id, id, tx))) throw AppError.unprocessable("They're already in this household", [{ field: "email", message: "They're already in this household" }]);
      const taken = (await this.members.count(id, tx)) + (await this.invitations.countOthers(id, email, tx));
      if (taken >= HOUSEHOLD.maxPeople) throw AppError.conflict(`A household can have up to ${HOUSEHOLD.maxPeople} people, counting invitations not yet answered`);
      await this.invitations.save({ householdId: id, email, role, tokenHash: hash(token), invitedBy: actor.id, expiresAt: new Date(Date.now() + HOUSEHOLD.inviteDays * 86_400_000) }, tx);
      return { email, role, householdId: id };
    });
    const link = `${env.clientUrl}/invite/${token}`;
    const { household } = await this.account.me(actor, householdId);
    const emailed = await this.mailer.trySend({ to: email, ...invitationEmail({ inviter: actor.fullName, household: household.name, role, link, days: HOUSEHOLD.inviteDays }) });
    return { email, link, emailed };
  }
}
