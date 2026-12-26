import type { HouseholdRole } from "../../../config/permissions";
import { button, type EmailContent, emailLayout, emailSubject, footnote, heading, paragraph } from "../../../shared/utils/mailer";
import type { InviteRole } from "../dto/member.dto";

/** Mirrored in client/src/utils/roles.ts. */
export const ROLE_NAMES: Record<HouseholdRole, string> = { owner: "Owner", manager: "Manager", helper: "Helper" };
const CAN: Record<InviteRole, string> = {
  manager: "You'll be able to run the lists, stock, meals and shopping trips.",
  helper: "You'll be able to see the lists, stock and meals, add to a list, and tick things off while shopping.",
};

export function invitationEmail(i: { inviter: string; household: string; role: InviteRole; link: string; days: number }): EmailContent {
  const lead = `${i.inviter} has invited you to join “${i.household}” as a ${ROLE_NAMES[i.role]}.`;
  const expiry = `The invitation lasts ${i.days} days and only works for this email address.`;
  const ignore = "If you don't know this person, you can ignore this email.";
  return {
    subject: emailSubject(`${i.inviter} invited you to their household`),
    html: emailLayout(heading("You're invited") + paragraph(`${lead}\n${CAN[i.role]}`) + button("See the invitation", i.link) + paragraph(expiry) + footnote(ignore), lead),
    text: `${lead}\n${CAN[i.role]}\n\nSee the invitation: ${i.link}\n\n${expiry}\n${ignore}`,
  };
}
