import { randomUUID } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { AUTH_CACHE_TTL_MS } from "../../../config/constants";
import { env } from "../../../config/env";
import { AppError } from "../../../shared/errors/AppError";
import type { Actor } from "../../../shared/http/actor";
import { runInTransaction, type Tx } from "../../../shared/repositories/transaction";
import { TtlCache } from "../../../shared/utils/ttlCache";
import type { SessionTokens } from "../dto/account.dto";
import { SessionRepository } from "../repositories/session.repository";
import { UserRepository } from "../repositories/user.repository";

const EXPIRED = "Your session has ended. Sign in again.";
/** Two tabs may refresh at the same moment; the loser's token is accepted for this long. */
const ROTATION_GRACE_MS = 30_000;

/** Issues, rotates, checks and revokes sessions. */
export class SessionService {
  static Instance = new SessionService();
  private readonly cache = new TtlCache<Actor>(AUTH_CACHE_TTL_MS);
  private constructor(
    private readonly sessions = SessionRepository.Instance,
    private readonly users = UserRepository.Instance,
  ) {}

  private sign(userId: string, sessionId: string, tokenId: string): SessionTokens & { expiresAt: Date } {
    const options = (expiresIn: string) => ({ subject: userId, expiresIn, algorithm: "HS256" }) as SignOptions;
    const refreshToken = jwt.sign({ sid: sessionId, jti: tokenId }, env.jwt.refreshSecret, options(env.jwt.refreshExpiresIn));
    return {
      accessToken: jwt.sign({ sid: sessionId }, env.jwt.accessSecret, options(env.jwt.accessExpiresIn)),
      refreshToken,
      expiresAt: new Date((jwt.decode(refreshToken) as { exp: number }).exp * 1000),
    };
  }

  private read(token: string, secret: string): { sid: string; sub: string; jti?: string } {
    try {
      return jwt.verify(token, secret, { algorithms: ["HS256"] }) as unknown as { sid: string; sub: string; jti?: string };
    } catch {
      throw AppError.unauthorised(EXPIRED);
    }
  }

  async start(userId: string, tx?: Tx): Promise<SessionTokens> {
    const id = randomUUID();
    const tokenId = randomUUID();
    const { expiresAt, ...tokens } = this.sign(userId, id, tokenId);
    await this.sessions.createSession({ id, userId, tokenId, expiresAt }, tx);
    return tokens;
  }

  async refresh(refreshToken: string): Promise<SessionTokens> {
    const claims = this.read(refreshToken, env.jwt.refreshSecret);
    const result = await runInTransaction(async (tx) => {
      const session = await this.sessions.lockSession(claims.sid, tx);
      if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
      if (claims.jti === session.tokenId) {
        const tokenId = randomUUID();
        const { expiresAt, ...tokens } = this.sign(session.userId, session.id, tokenId);
        await this.sessions.rotate(session.id, { tokenId, previousTokenId: session.tokenId, expiresAt }, tx);
        return tokens;
      }
      if (claims.jti === session.previousTokenId && Date.now() - session.rotatedAt.getTime() < ROTATION_GRACE_MS) {
        const { accessToken, refreshToken: next } = this.sign(session.userId, session.id, session.tokenId);
        return { accessToken, refreshToken: next };
      }
      await this.sessions.revoke(session.id, tx); // an old token came back: treat the session as stolen
      return null;
    });
    if (!result) {
      this.cache.deleteWhere((a) => a.sessionId === claims.sid);
      throw AppError.unauthorised(EXPIRED);
    }
    return result;
  }

  /** The person behind an access token. Cached briefly; signing out clears it at once on this instance. */
  async authenticate(accessToken: string): Promise<Actor> {
    const { sid } = this.read(accessToken, env.jwt.accessSecret);
    const cached = this.cache.get(sid);
    if (cached) return cached;
    const user = await this.users.findBySession(sid);
    if (!user || user.status !== "active") throw AppError.unauthorised(EXPIRED);
    const viewingSample = user.viewingSample && Boolean(user.sampleHouseholdId);
    // The sample household is theirs alone, whatever they are at home.
    const role = viewingSample ? "owner" : user.role;
    const actor: Actor = {
      id: user.id,
      sessionId: sid,
      email: user.email,
      fullName: user.fullName,
      householdId: viewingSample ? user.sampleHouseholdId! : user.householdId,
      homeHouseholdId: user.householdId,
      viewingSample,
      roles: env.platformAdminEmails.includes(user.email.toLowerCase()) ? [role, "admin"] : [role],
      timeZone: user.timeZone,
    };
    this.cache.set(sid, actor);
    return actor;
  }

  async end(sessionId: string): Promise<void> {
    await this.sessions.revoke(sessionId);
    this.cache.deleteWhere((a) => a.sessionId === sessionId);
  }

  /** Call after anything that changes what an Actor carries. */
  invalidateUser(userId: string): void {
    this.cache.deleteWhere((a) => a.id === userId);
  }

  async endAll(userId: string, tx: Tx): Promise<void> {
    await this.sessions.revokeAllForUser(userId, tx);
    this.invalidateUser(userId);
  }
}
