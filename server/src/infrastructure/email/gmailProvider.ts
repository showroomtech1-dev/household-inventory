import nodemailer, { type Transporter } from "nodemailer";
import { APP_NAME } from "../../config/constants";
import { env } from "../../config/env";
import { type EmailMessage, type EmailProvider, SEND_TIMEOUT_MS } from "./emailProvider";

/** Gmail SMTP with an app password (EMAIL_USER / EMAIL_PASSWORD). */
export class GmailProvider implements EmailProvider {
  readonly name = "nodemailer";
  readonly configured = Boolean(env.email.user && env.email.password);
  private transport?: Transporter;

  async send(message: EmailMessage): Promise<void> {
    this.transport ??= nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: env.email.user, pass: env.email.password },
      connectionTimeout: SEND_TIMEOUT_MS,
      greetingTimeout: SEND_TIMEOUT_MS,
      socketTimeout: SEND_TIMEOUT_MS,
    });
    // The mailbox is shared with other apps, so keep its address but always show this app's name.
    await this.transport.sendMail({ ...message, from: { name: APP_NAME, address: env.email.from?.match(/<([^>]+)>/)?.[1] ?? env.email.user! } });
  }
}
