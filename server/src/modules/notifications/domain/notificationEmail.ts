import { button, type EmailContent, emailLayout, emailSubject, footnote, heading, paragraph } from "../../../shared/utils/mailer";

export function notificationEmail(n: { title: string; body: string; linkPath: string | null }, clientUrl: string): EmailContent {
  const url = `${clientUrl}${n.linkPath ?? "/notifications"}`;
  const footer = "You can choose which emails you receive in Settings.";
  return {
    subject: emailSubject(n.title),
    html: emailLayout(heading(n.title) + paragraph(n.body) + button("Open HomeStock", url) + footnote(footer), n.body),
    text: `${n.title}\n\n${n.body}\n\n${url}\n\n${footer}`,
  };
}

/** Reserved names can never receive mail. */
export const canReceiveEmail = (email: string) => !/(\.(local|localhost|test|invalid|example)|@example\.(com|org|net))$/i.test(email);
export const retryDelayMinutes = (attempts: number) => 2 ** attempts;
