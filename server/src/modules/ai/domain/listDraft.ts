import { z } from "zod";
import { flag, itemName, itemProperties, itemQuantity, itemUnit, list, object, UNIT_RULE } from "./draftItems";
import { looseBoolean, looseList, looseText } from "./lenient";
import { DATA_RULE, joinSections, section } from "./prompt";

export const listReply = z.object({
  items: looseList(z.object({ name: itemName, quantity: itemQuantity, unit: itemUnit, suggested: looseBoolean })),
  unclear: looseList(looseText),
});

export const LIST_JSON_SCHEMA = object({
  items: list(object({ ...itemProperties, suggested: flag("true when the person gave no amount and you put one in; false when the amount is theirs.") }), "One entry per thing to buy, in the order written."),
  unclear: list({ type: "string" }, "Words that might be something to buy but that you couldn't make out, copied as written. Empty when everything was clear."),
});

export const LIST_SYSTEM = `You turn a shopping list someone typed or pasted into separate items. It may be messy: a chat message, one long line, misspelt, in Nigerian English or Pidgin.

- One item per thing to buy. Fix obvious spelling, but never swap one item for another.
- Take only what is written. Don't add ingredients, extras or things they might also need. If they name a dish, don't break it into ingredients: put it in "unclear".
- Leave out greetings, prices, shop names and anything that isn't something to buy.
- When no amount is given, use 1 of the usual unit and mark it as suggested.
- When the same item appears twice, combine the amounts if the units match.
- When you can't tell what something is, put it in "unclear" rather than guessing.
- ${UNIT_RULE}
- ${DATA_RULE}`;

export const listPrompt = (typed: string, knownItems: string[]) => joinSections(section("known_items", knownItems.join(", ")), section("typed_list", typed), "List the items to buy.");
