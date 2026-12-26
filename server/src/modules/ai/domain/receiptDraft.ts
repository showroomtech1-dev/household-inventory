import { z } from "zod";
import { itemName, itemProperties, itemQuantity, itemUnit, list, number, object, text, UNIT_RULE, flag } from "./draftItems";
import { looseBoolean, looseList, looseNumber, looseText } from "./lenient";
import { DATA_RULE, joinSections, section } from "./prompt";

export const receiptReply = z.object({
  shopName: looseText,
  date: looseText,
  total: looseNumber,
  items: looseList(z.object({ name: itemName, quantity: itemQuantity, unit: itemUnit, totalPrice: looseNumber, suggested: looseBoolean })),
  unclear: looseList(looseText),
});

export const RECEIPT_JSON_SCHEMA = object({
  shopName: text("The shop or market as printed or written. Copy the spelling from <markets> when it is the same place. Empty when it isn't shown."),
  date: text("The date of the shopping as YYYY-MM-DD. Empty when it isn't shown or can't be read."),
  total: number("The final total paid. -1 when it isn't shown."),
  items: list(
    object({ ...itemProperties, totalPrice: number("What was paid for the whole line, not the price of one. -1 when it isn't shown or can't be read."), suggested: flag("true when the amount or unit isn't written and you put one in.") }),
    "One entry per thing bought, in order.",
  ),
  unclear: list({ type: "string" }, "Lines you could see but not read with confidence, described briefly. Empty when everything was readable."),
});

export const RECEIPT_SYSTEM = `You read a photo of a shopping receipt, or of a handwritten list of what someone bought, and write down what was bought.

- Copy only what you can see. Never invent an item, a price, a date or a shop. A shorter honest list is better than a complete-looking guess.
- Turn shop shorthand into the plain name of the item ("GV LG RICE 5KG" is Rice, 5 kg). When you aren't sure what the shorthand means, put the line in "unclear".
- When a line shows an amount and a price for one, work out the price for the whole line.
- Leave out totals, VAT, discounts, change, loyalty points, bags given free and payment details.
- Several photos are parts of the same receipt: don't list a line twice where they overlap.
- Dates are day first unless the receipt is clearly from somewhere that writes the month first.
- Never write down a card number, a phone number or a person's name.
- ${UNIT_RULE}
- ${DATA_RULE}`;

export const receiptPrompt = (today: string, markets: string[], knownItems: string[]) =>
  joinSections(section("today", today), section("markets", markets.join(", ")), section("known_items", knownItems.join(", ")), "Write down what was bought.");

/** A real date, not in the future and not absurdly old. */
export function usableDate(value: string, today: string): string | null {
  const day = value.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || !new Date(day).toISOString().startsWith(day)) return null;
  return day <= today && Date.parse(today) - Date.parse(day) < 5 * 366 * 86_400_000 ? day : null;
}
