import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { DEFAULT_CURRENCY, DEFAULT_TIME_ZONE, OTP } from "../../../config/constants";
import { env } from "../../../config/env";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { MailerService } from "../../../shared/services/mailer.service";
import { codeEmail } from "../domain/authEmails";
import type { CodePurpose, SessionTokens, UserRecord } from "../dto/account.dto";
import { AuthCodeRepository } from "../repositories/authCode.repository";
import { HouseholdRepository } from "../repositories/household.repository";
import { MemberRepository } from "../repositories/member.repository";
import { UserRepository } from "../repositories/user.repository";
import type { RegisterInput } from "../validators/account.schema";
import { SessionService } from "./session.service";

const BAD_CODE = "That code is wrong or has expired. Request a new one.";
const BAD_LOGIN = "Email or password is incorrect";
/** Compared against when the account doesn't exist, so timing doesn't reveal who has one. */
const DUMMY_HASH = bcrypt.hashSync("no-such-account", env.bcryptRounds);

export class AuthService {
  static Instance = new AuthService();
  private readonly google = new OAuth2Client();
  private constructor(
    private readonly users = UserRepository.Instance,
    private readonly households = HouseholdRepository.Instance,
    private readonly members = MemberRepository.Instance,
    private readonly codes = AuthCodeRepository.Instance,
    private readonly sessions = SessionService.Instance,
    private readonly mailer = MailerService.Instance,
  ) {}

  authenticate(accessToken: string): Promise<Actor> {
    return this.sessions.authenticate(accessToken);
  }

  private async createAccount(data: Partial<UserRecord> & { email: string; fullName: string }, tx: Tx): Promise<UserRecord> {
    const household = await this.households.createHousehold({ name: `${data.fullName.split(" ")[0]}'s home`, currency: DEFAULT_CURRENCY }, tx);
    const user = await this.users.createUser({ timeZone: DEFAULT_TIME_ZONE, ...data, householdId: household.id }, tx);
    await this.members.add({ householdId: household.id, userId: user.id, role: "owner" }, tx);
    return user;
  }

  /** Creates an unverified account and emails a code. Nobody is signed in until the code is entered. */
  async register(input: RegisterInput): Promise<{ email: string }> {
    const existing = await this.users.findForAuth({ email: input.email });
    if (existing?.emailVerifiedAt) throw AppError.conflict("An account with this email already exists. Sign in instead.");
    const passwordHash = await bcrypt.hash(input.password, env.bcryptRounds);
    const user = await runInTransaction(async (tx) => {
      if (!existing) return this.createAccount({ email: input.email, fullName: input.fullName, timeZone: input.timeZone ?? DEFAULT_TIME_ZONE, passwordHash }, tx);
      await this.users.updateUser(existing.id, { fullName: input.fullName, passwordHash }, tx);
      return { ...existing, fullName: input.fullName };
    });
    await this.sendCode(user, "verify_email");
    return { email: user.email };
  }

  async verifyEmail(email: string, code: string): Promise<SessionTokens> {
    const user = await this.users.findForAuth({ email });
    return this.redeem(user, "verify_email", code, async (tx, u) => {
      await this.users.updateUser(u.id, { emailVerifiedAt: new Date() }, tx);
      return this.sessions.start(u.id, tx);
    });
  }

  async login(email: string, password: string): Promise<SessionTokens> {
    const user = await this.users.findForAuth({ email });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user?.passwordHash || !matches) throw AppError.unauthorised(BAD_LOGIN);
    if (user.status !== "active") throw AppError.forbidden("This account is disabled");
    if (!user.emailVerifiedAt) throw AppError.forbidden("Verify your email first", [{ field: "email", message: "unverified" }]);
    return this.sessions.start(user.id);
  }

  /** Signs in with a Google ID token: finds the person by Google id, then by verified email, else creates an account. */
  async loginWithGoogle(credential: string, timeZone?: string): Promise<SessionTokens> {
    if (!env.googleClientId) throw AppError.unavailable("Google sign-in is not configured");
    const profile = await this.google
      .verifyIdToken({ idToken: credential, audience: env.googleClientId })
      .then((t) => t.getPayload())
      .catch(() => undefined);
    if (!profile?.sub || !profile.email || !profile.email_verified) throw AppError.unauthorised("Google sign-in didn't work. Try again.");
    const email = profile.email.toLowerCase();

    const user = await runInTransaction(async (tx) => {
      const linked = await this.users.findForAuth({ googleId: profile.sub }, tx);
      if (linked) return linked;
      const google = { googleId: profile.sub, avatarUrl: profile.picture ?? null };
      const byEmail = await this.users.findForAuth({ email }, tx);
      if (!byEmail) return this.createAccount({ email, fullName: profile.name?.slice(0, 120) || email.split("@")[0], timeZone: timeZone ?? DEFAULT_TIME_ZONE, emailVerifiedAt: new Date(), ...google }, tx);
      // Whoever set a password without ever proving they own this address must not keep a way in.
      const unproven = byEmail.emailVerifiedAt ? {} : { emailVerifiedAt: new Date(), passwordHash: null };
      await this.users.updateUser(byEmail.id, { ...google, ...unproven }, tx);
      return byEmail;
    });
    if (user.status !== "active") throw AppError.forbidden("This account is disabled");
    return this.sessions.start(user.id);
  }

  /** Always succeeds, so it can't be used to find out who has an account. */
  async resendCode(email: string, purpose: CodePurpose): Promise<void> {
    const user = await this.users.findForAuth({ email });
    if (!user || user.status !== "active") return;
    if (purpose === "verify_email" && user.emailVerifiedAt) return;
    await this.sendCode(user, purpose);
  }

  /** The emailed code proves ownership, so resetting also verifies the address. Every other device is signed out. */
  async resetPassword(email: string, code: string, password: string): Promise<SessionTokens> {
    const user = await this.users.findForAuth({ email });
    const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
    return this.redeem(user, "reset_password", code, async (tx, u) => {
      await this.users.updateUser(u.id, { passwordHash, emailVerifiedAt: u.emailVerifiedAt ?? new Date() }, tx);
      await this.sessions.endAll(u.id, tx);
      return this.sessions.start(u.id, tx);
    });
  }

  private hash(userId: string, purpose: CodePurpose, code: string): string {
    return createHmac("sha256", env.jwt.accessSecret).update(`${userId}:${purpose}:${code}`).digest("hex");
  }

  private async sendCode(user: UserRecord, purpose: CodePurpose): Promise<void> {
    const code = String(randomInt(0, 10 ** OTP.digits)).padStart(OTP.digits, "0");
    const expiresAt = new Date(Date.now() + env.otpTtlMinutes * 60_000);
    await runInTransaction((tx) => this.codes.issue({ userId: user.id, purpose, codeHash: this.hash(user.id, purpose, code), expiresAt }, tx));
    const sent = await this.mailer.trySend({ to: user.email, ...codeEmail(purpose, user.fullName, code, env.otpTtlMinutes) });
    if (!sent) throw AppError.unavailable("We couldn't send the email just now. Try again in a moment.");
  }

  private async redeem<T>(user: UserRecord | null, purpose: CodePurpose, code: string, work: (tx: Tx, user: UserRecord) => Promise<T>): Promise<T> {
    const live = user ? await this.codes.attempt(user.id, purpose, OTP.maxAttempts) : null;
    const matches = Boolean(live && user) && timingSafeEqual(Buffer.from(live!.codeHash), Buffer.from(this.hash(user!.id, purpose, code)));
    if (!matches) throw AppError.unprocessable(BAD_CODE, [{ field: "code", message: BAD_CODE }]);
    return runInTransaction(async (tx) => {
      if (!(await this.codes.consume(live!.id, tx))) throw AppError.unprocessable(BAD_CODE, [{ field: "code", message: BAD_CODE }]);
      return work(tx, user!);
    });
  }
}
