import { can, type HouseholdRole } from "../../../config/permissions";
import { DEFAULT_CURRENCY, HOUSEHOLD } from "../../../config/constants";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { logger } from "../../../infrastructure/logger/logger";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import type { MeDTO } from "../dto/account.dto";
import type { MyHouseholdsDTO, PeopleDTO } from "../dto/member.dto";
import { HouseholdRepository } from "../repositories/household.repository";
import { InvitationRepository } from "../repositories/invitation.repository";
import { MemberRepository } from "../repositories/member.repository";
import { UserRepository } from "../repositories/user.repository";
import type { CreateHouseholdInput } from "../validators/account.schema";
import { AccountService } from "./account.service";
import { SessionService } from "./session.service";

const NOT_A_MEMBER = "That person is no longer in this household";
const LAST_OWNER = "A household needs an owner. Make someone else an owner first.";

/** The sample household belongs to one person, so nobody can be added to it or taken out. */
export function realHousehold(actor: Actor): string {
  if (actor.viewingSample) throw AppError.conflict("You're looking at sample data. Go back to your household first.");
  return actor.householdId;
}

/** Who is in a household, what they are, and moving between households. */
export class MemberService {
  static Instance = new MemberService();
  private constructor(
    private readonly members = MemberRepository.Instance,
    private readonly invitations = InvitationRepository.Instance,
    private readonly households = HouseholdRepository.Instance,
    private readonly users = UserRepository.Instance,
    private readonly account = AccountService.Instance,
    private readonly sessions = SessionService.Instance,
  ) {}

  async people(actor: Actor): Promise<PeopleDTO> {
    const householdId = realHousehold(actor);
    const manages = can(actor, "member.manage");
    const [members, invitations] = await Promise.all([this.members.list(householdId), manages ? this.invitations.sent(householdId) : []]);
    return { members: members.map((m) => ({ ...m, email: manages || m.userId === actor.id ? m.email : null })), invitations };
  }

  async mine(actor: Actor): Promise<MyHouseholdsDTO> {
    const [households, invitations] = await Promise.all([this.members.households(actor.id), this.invitations.forEmail(actor.email)]);
    return {
      households: households.map((h) => ({ ...h, current: h.id === actor.homeHouseholdId })),
      invitations: invitations.map(({ email: _email, ...i }) => i),
    };
  }

  /** Locks the household and checks the caller still owns it: the role on their session can be a minute old. */
  async asOwner(actor: Actor, tx: Tx): Promise<string> {
    const householdId = realHousehold(actor);
    await this.members.lockHousehold(householdId, tx);
    if ((await this.members.roleOf(actor.id, householdId, tx)) !== "owner") throw AppError.forbidden("Only an owner can do that");
    return householdId;
  }

  async changeRole(actor: Actor, userId: string, role: HouseholdRole): Promise<void> {
    await runInTransaction(async (tx) => {
      const householdId = await this.asOwner(actor, tx);
      const current = await this.members.roleOf(userId, householdId, tx);
      if (!current) throw AppError.notFound(NOT_A_MEMBER);
      if (current === "owner" && role !== "owner") await this.keepAnOwner(householdId, tx);
      await this.members.setRole(userId, householdId, role, tx);
    });
    this.sessions.invalidateUser(userId);
  }

  async remove(actor: Actor, userId: string): Promise<void> {
    if (userId === actor.id) throw AppError.conflict("Use “Leave household” to take yourself out");
    await runInTransaction(async (tx) => {
      const householdId = await this.asOwner(actor, tx);
      if (!(await this.members.roleOf(userId, householdId, tx))) throw AppError.notFound(NOT_A_MEMBER);
      await this.takeOut(userId, householdId, tx);
    });
    this.sessions.invalidateUser(userId);
  }

  async leave(actor: Actor): Promise<MeDTO> {
    const next = await runInTransaction(async (tx) => {
      const householdId = realHousehold(actor);
      await this.members.lockHousehold(householdId, tx);
      const role = await this.members.roleOf(actor.id, householdId, tx);
      if (role === "owner") await this.keepAnOwner(householdId, tx);
      return this.takeOut(actor.id, householdId, tx);
    });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, next);
  }

  /** For someone who looks after another home too. They own it, and it opens straight away. */
  async addHousehold(actor: Actor, input: CreateHouseholdInput): Promise<MeDTO> {
    const householdId = await runInTransaction(async (tx) => {
      // So two at once can't go past the limit.
      await this.users.lock(actor.id, tx);
      const owned = (await this.members.households(actor.id, tx)).filter((h) => h.role === "owner").length;
      if (owned >= HOUSEHOLD.maxOwned) throw AppError.conflict(`You can own up to ${HOUSEHOLD.maxOwned} households`);
      const { id } = await this.households.createHousehold(input, tx);
      await this.members.add({ householdId: id, userId: actor.id, role: "owner" }, tx);
      await this.users.updateUser(actor.id, { householdId: id, viewingSample: false }, tx);
      return id;
    });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, householdId);
  }

  async switchTo(actor: Actor, householdId: string): Promise<MeDTO> {
    await runInTransaction(async (tx) => {
      // Held until the move is saved, so being removed at the same moment can't leave them inside.
      await this.members.lockHousehold(householdId, tx);
      if (!(await this.members.roleOf(actor.id, householdId, tx))) throw AppError.notFound("You're not in that household");
      await this.users.updateUser(actor.id, { householdId, viewingSample: false }, tx);
    });
    this.sessions.invalidateUser(actor.id);
    return this.account.me(actor, householdId);
  }

  /** Takes everyone out and closes it for good. The records stay in the database, but nobody can open them. */
  async deleteHousehold(actor: Actor, householdId: string): Promise<MeDTO> {
    const people = await runInTransaction(async (tx) => {
      const found = await this.members.lockHousehold(householdId, tx);
      const role = found ? await this.members.roleOf(actor.id, householdId, tx) : null;
      if (!role) throw AppError.notFound("You're not in that household");
      if (role !== "owner") throw AppError.forbidden("Only an owner can delete a household");
      const ids = await this.members.everyone(householdId, tx);
      for (const id of ids) await this.takeOut(id, householdId, tx);
      await this.households.softDelete(householdId, tx);
      return ids;
    });
    people.forEach((id) => this.sessions.invalidateUser(id));
    logger.info({ actorId: actor.id, householdId, people: people.length }, "household deleted");
    const now = await this.users.findForAuth({ id: actor.id });
    return this.account.me(actor, actor.viewingSample ? actor.householdId : now?.householdId);
  }

  private async keepAnOwner(householdId: string, tx: Tx): Promise<void> {
    if ((await this.members.owners(householdId, tx)) < 2) throw AppError.conflict(LAST_OWNER);
  }

  /** Ends a membership. Whoever was in that household is moved to one of their others, or to a new one of their own. */
  private async takeOut(userId: string, householdId: string, tx: Tx): Promise<string> {
    // Locked first: if two of their households go at once, the second must see where the first one sent them.
    await this.users.lock(userId, tx);
    await this.members.leave(userId, householdId, tx);
    const user = await this.users.findForAuth({ id: userId }, tx);
    if (!user) throw AppError.notFound(NOT_A_MEMBER);
    if (user.householdId !== householdId) return user.householdId;
    const [other] = await this.members.households(userId, tx);
    const next = other?.id ?? (await this.ownHousehold(user, tx));
    await this.users.updateUser(userId, { householdId: next }, tx);
    return next;
  }

  private async ownHousehold(user: { id: string; fullName: string }, tx: Tx): Promise<string> {
    const { id } = await this.households.createHousehold({ name: `${user.fullName.split(" ")[0]}'s home`, currency: DEFAULT_CURRENCY }, tx);
    await this.members.add({ householdId: id, userId: user.id, role: "owner" }, tx);
    return id;
  }
}
