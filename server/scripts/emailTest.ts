import { MailerService } from "../src/shared/services/mailer.service";
import { emailLayout, emailSubject, heading, paragraph } from "../src/shared/utils/mailer";

/** npm run email:test -- you@example.com */
const to = process.argv[2];
if (!to) {
  console.error("Usage: npm run email:test -- <address>");
  process.exit(1);
}
const text = "If you can read this, HomeStock can send email.";
MailerService.Instance.send({ to, subject: emailSubject("Test email"), html: emailLayout(heading("Test email") + paragraph(text)), text }).then(
  () => console.log("Sent"),
  (err: Error) => {
    console.error(err.message);
    process.exit(1);
  },
);
