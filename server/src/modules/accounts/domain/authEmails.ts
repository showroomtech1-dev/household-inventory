import { codeBox, type EmailContent, emailLayout, emailSubject, footnote, heading, paragraph } from "../../../shared/utils/mailer";
import type { CodePurpose } from "../dto/account.dto";

const COPY: Record<CodePurpose, { subject: string; heading: string; lead: string }> = {
  verify_email: { subject: "Verify your email", heading: "Verify your email", lead: "Enter this code to finish creating your account." },
  reset_password: { subject: "Reset your password", heading: "Reset your password", lead: "Enter this code to choose a new password." },
};

export function codeEmail(purpose: CodePurpose, fullName: string, code: string, ttlMinutes: number): EmailContent {
  const copy = COPY[purpose];
  const greeting = `Hello ${fullName.split(" ")[0]},`;
  const expiry = `The code expires in ${ttlMinutes} minutes.`;
  const ignore = "If you didn't ask for this, you can ignore this email.";
  return {
    subject: emailSubject(copy.subject),
    html: emailLayout(heading(copy.heading) + paragraph(`${greeting}\n${copy.lead}`) + codeBox(code) + paragraph(expiry) + footnote(ignore), copy.lead),
    text: `${greeting}\n\n${copy.lead}\n\nYour code: ${code}\n\n${expiry}\n${ignore}`,
  };
}
