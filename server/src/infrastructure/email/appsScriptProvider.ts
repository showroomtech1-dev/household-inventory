import { APP_NAME } from "../../config/constants";
import { env } from "../../config/env";
import { type EmailMessage, type EmailProvider, SEND_TIMEOUT_MS } from "./emailProvider";

/** Google Apps Script web app. It answers HTTP 200 even on failure, so the JSON status decides. */
export class AppsScriptProvider implements EmailProvider {
  readonly name = "script";
  readonly configured = Boolean(env.email.scriptUrl);

  async send(message: EmailMessage): Promise<void> {
    const res = await fetch(env.email.scriptUrl!, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ to: message.to, subject: message.subject, htmlBody: message.html, html: message.html, body: message.text, text: message.text, name: APP_NAME }),
      redirect: "follow",
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Apps Script answered HTTP ${res.status}`);
    const reply = (await res.json().catch(() => null)) as { status?: string; success?: boolean; message?: string } | null;
    if (!reply) throw new Error("Apps Script did not return JSON");
    if (reply.status === "error" || reply.success === false) throw new Error(`Apps Script: ${reply.message ?? "failed"}`);
  }
}
