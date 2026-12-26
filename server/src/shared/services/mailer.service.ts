import { env } from "../../config/env";
import { AppsScriptProvider } from "../../infrastructure/email/appsScriptProvider";
import type { EmailMessage, EmailProvider } from "../../infrastructure/email/emailProvider";
import { GmailProvider } from "../../infrastructure/email/gmailProvider";
import { logger } from "../../infrastructure/logger/logger";

/** The single door for outgoing mail: the chosen provider first, then the other as a fallback. */
export class MailerService {
  static Instance = new MailerService();
  private constructor(private readonly providers: EmailProvider[] = [new GmailProvider(), new AppsScriptProvider()]) {}

  private order(): EmailProvider[] {
    if (env.email.provider === "none") return [];
    const primary = this.providers.filter((p) => p.name === env.email.provider);
    const others = env.email.fallback ? this.providers.filter((p) => p.name !== env.email.provider) : [];
    return [...primary, ...others].filter((p) => p.configured);
  }

  get enabled(): boolean {
    return this.order().length > 0;
  }

  async send(message: EmailMessage): Promise<void> {
    const failures: string[] = [];
    for (const provider of this.order()) {
      try {
        await provider.send(message);
        return;
      } catch (err) {
        failures.push(`${provider.name}: ${err instanceof Error ? err.message : "failed"}`);
      }
    }
    throw new Error(failures.join("; ") || "Email is not configured");
  }

  /** Never throws: an email problem must not fail the action that caused it. */
  async trySend(message: EmailMessage): Promise<boolean> {
    try {
      await this.send(message);
      return true;
    } catch (err) {
      logger.warn({ reason: err instanceof Error ? err.message : "unknown" }, "email could not be sent");
      return false;
    }
  }
}
