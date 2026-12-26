export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}
export interface EmailProvider {
  readonly name: "nodemailer" | "script";
  readonly configured: boolean;
  send(message: EmailMessage): Promise<void>;
}
export const SEND_TIMEOUT_MS = 20_000;
