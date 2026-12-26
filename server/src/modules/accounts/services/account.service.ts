import bcrypt from "bcryptjs";
import { env } from "../../../config/env";
import { can, permissionsOf } from "../../../config/permissions";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import type { MeDTO } from "../dto/account.dto";
import { HouseholdRepository } from "../repositories/household.repository";
import { UserRepository } from "../repositories/user.repository";
import type { UpdateHouseholdInput, UpdateMeInput } from "../validators/account.schema";
import { SessionService } from "./session.service";

export class AccountService {
  static Instance = new AccountService();
  private constructor(
    private readonly users = UserRepository.Instance,
    private readonly households = HouseholdRepository.Instance,
    private readonly sessions = SessionService.Instance,
  ) {}

  async me(actor: Actor, householdId = actor.householdId): Promise<MeDTO> {
    const me = await this.users.me(actor.id, householdId);
    if (!me) throw AppError.unauthorised();
    // The role comes from the household being opened, which isn't always the one on the session.
    const isAdmin = can(actor, "ai.managekeys");
    return { ...me, permissions: permissionsOf({ roles: isAdmin ? [me.role, "admin"] : [me.role] }), isAdmin };
  }

  async updateMe(actor: Actor, input: UpdateMeInput): Promise<MeDTO> {
    await this.users.updateUser(actor.id, input);
    this.sessions.invalidateUser(actor.id);
    return this.me(actor);
  }

  async updateHousehold(actor: Actor, input: UpdateHouseholdInput): Promise<MeDTO> {
    await this.households.updateHousehold(actor.householdId, input);
    return this.me(actor);
  }

  async changePassword(actor: Actor, current: string | undefined, password: string): Promise<void> {
    const user = await this.users.findForAuth({ id: actor.id });
    if (user?.passwordHash && !(await bcrypt.compare(current ?? "", user.passwordHash))) {
      throw AppError.unprocessable("Your current password is incorrect", [{ field: "currentPassword", message: "Your current password is incorrect" }]);
    }
    await this.users.updateUser(actor.id, { passwordHash: await bcrypt.hash(password, env.bcryptRounds) });
  }
}
