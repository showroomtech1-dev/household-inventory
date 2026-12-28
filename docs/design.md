# How HomeStock works

## Rules it is built around

- **Ticking isn't having.** Ticking an item says it was bought. Stock changes only when someone confirms what reached home, or adjusts it by hand.
- **Planned, bought and stocked amounts are separate.** A list can say 5 kg, the trip 4 kg, and the stock can go up by 3 kg.
- **History is never rewritten.** A correction keeps the first values beside the new ones and adds an entry to the trip's log. A corrected price replaces the old price record without deleting it.
- **Prices compare like with like.** They're worked out for one base unit: kg with g, litre with ml. A bag and a kg are never compared; each has its own history.
- **Nothing is invented.** Suggestions, trends and reports come only from recorded data, and say so when there isn't enough.
- **Sample data is a separate household.** A banner stays on screen while it's open, and deleting it can't touch real records.

## Main journeys

1. **Plan:** choose meals, combine shared ingredients, subtract what's at home, edit the amounts, add to a list.
2. **Shop:** open Market Mode, tick, enter prices. Without signal, ticks and prices stay on the phone and are sent when it returns.
3. **Finish:** choose the market and date. A trip is saved, and unbought items can move to a new list.
4. **Bring home:** confirm what arrived. Items kept in another unit ask how much that was.
5. **Review the day:** everything bought that day, across all its trips, with what was spent and how prices compare with last time. Each item can be rated good, okay or bad, with a note.
6. **Cook:** follow the meal's steps, written once by an owner or manager with optional times and photos, and tick them off. Then record the pot, its portions and what went into it. Ingredients start from the recipe, and any of them can be changed, taken off or added, then or later from Edit. What is kept at home comes out of household stock. Anyone at home marks portions eaten, almost finished or finished, and one alert says when it's gone and how long it lasted.
7. **Run low:** stock reaching its minimum, or being marked almost finished, raises one alert and one suggestion.

## Architecture

```
client  page/component -> hook -> endpoint -> transport (axios)
server  route -> controller -> service -> repository -> PostgreSQL
```

- The API is under `/api/v1` and always answers `{ success, message, statusCode, data, errors, meta }`.
- Each request works for one household, taken from the signed-in session. Opening another household checks membership first.
- Creating a trip or a list accepts an `Idempotency-Key`, so a retry on a bad connection can't save twice.
- Sessions use a short access token and a rotating refresh token. Passwords are hashed with bcrypt, and email codes expire.
- Background jobs run inside the API. Database locks stop two copies doing the same job.

## Database

One schema, `household_inventory`, with foreign keys and check constraints. Every household record carries `household_id`.

| Area | Tables |
| --- | --- |
| Accounts | `users`, `households`, `household_members`, `household_invitations`, `user_sessions`, `auth_codes` |
| Catalogue | `items`, `item_categories`, `markets` |
| Meals | `meals`, `meal_ingredients`, `meal_steps`, `meal_step_photos`, `cooked_foods`, `cooked_food_ingredients` |
| Shopping | `shopping_lists`, `shopping_list_items`, `shopping_trips`, `shopping_trip_items`, `shopping_trip_corrections`, `shopping_trip_item_photos`, `shopping_trip_item_reviews`, `shopping_trip_services`, `shopping_trip_service_items` |
| Prices | `price_history` |
| Stock | `household_inventories`, `inventory_transactions` |
| Alerts | `notifications`, `notification_preferences`, `notification_deliveries`, `shopping_reminders` |
| Retries | `idempotency_keys` |

## People and roles

| Role | Can do |
| --- | --- |
| Owner | Everything, including inviting and removing people, changing roles and household settings |
| Manager | Lists, stock, meals, trips, markets, prices, categories and reports |
| Helper | See lists, stock and meals, add to a list, tick and price items while shopping, mark stock as low or finished, record cooked food and what's left of it |

- `server/src/config/permissions.ts` holds what each role may do, and every route names the permission it needs. The app gets the same list and hides the rest.
- A helper is never sent trips, price history, reports, the day's review or the spending part of the dashboard. They do see the last price, last rating and running total on a list, because they shop with it.
- Changing household stock from a pot's ingredients, and removing a pot, need an owner or manager. A helper can still list what went in.
- **Invitations** are sent by email and last 7 days. The owner also gets the link to share by hand. Only the invited address can accept, and only a hash of the link is stored.
- **A person can be in several households** and sees one at a time. They can add up to 10 of their own, for a home they look after elsewhere, or be invited to someone else's. With more than one, the open household is named at the top of every page, and that is where they switch. Joining keeps their own. If they are removed from their only one, they get a new empty household.
- **Deleting a household** needs an owner, who types its name. Everyone in it moves to another of their households, or to a new empty one. Its records stay in the database but can't be opened from the app, and its invitations stop working.
- A household always keeps at least one owner. Changes to members lock the household, so two at once can't leave it without one.
- A change of role or a removal applies to the person's next request.

## AI help

- `AiService` is the only way to a model. It picks the key, calls the provider, checks the answer against a schema, retries once if it can't be used, records the use and takes the tokens.
- **Which key:** a person's own before the shared one, and a key pinned to the task before the one in use.
- **Backups:** if a model is out of quota or busy, the starred models of the same owner take over in order. A person's key never falls back to the shared one, or the other way round. With nothing starred there is no backup.
- **Keys** are sealed with AES-256-GCM and tied to their owner and provider. Only the last four characters are ever sent out, and removing a key erases it.
- **Tokens** are counted on the shared key only. Each change to a balance is written with a ledger row in one transaction, and a failed answer costs nothing.
- **What is sent:** what the person typed or photographed, the form they are filling in, and the names of the household's items. Receipts also send market names. Unit suggestions send only the item's name. Prices, stock, names and emails are not sent.
- **What is kept:** counts, model and timing. In development only, the start of an answer that couldn't be used is written to the log.
- **Typed text is data:** it goes into the prompt inside tags it can't close, and the instructions say to ignore anything in it that reads like an order.
- Tables: `ai_credentials`, `ai_usage_logs`, `ai_settings`, `ai_credit_accounts` and `ai_credit_transactions`.

## Look and feel

- Zobo maroon is the brand, plantain yellow the accent. Green, amber and red are kept for stock states.
- The **jar** is the signature: full, nearly empty, or an empty outline. Shape and text carry the meaning as well as colour.
- Colours are named tokens in `client/src/styles/globals.css`, with a dark set. Headings use Bricolage Grotesque, text Figtree.
- Phones come first: a bottom tab bar, dialogs that slide up, and large targets in Market Mode.
- Each chart uses one colour, starts bars at zero, and can be shown as a table.

## Edge cases handled

| Case | What happens |
| --- | --- |
| Signal lost while shopping | Ticks are kept on the phone and retried |
| An item bought without a price | Saved and counted as unpriced, never as zero |
| The same ingredient in several meals | Merged when the units convert, otherwise listed separately |
| Finished twice | One alert per time it runs out |
| Something forgotten or recorded by mistake | It can be added, swapped or taken off from the trip or while confirming what reached home, and the trip's log says so |
| Paid to have items ground or cut at the market | One price for one or several items, with an optional description, such as how it splits. It counts in spending and reports, never in item prices or stock |
| An ingredient kept in bottles, but the recipe says ml | The row says stock only changes once the amount is given in bottles |
| More used than was recorded at home | That item becomes finished, never below zero |
| Food marked finished by mistake | "Some is still left" brings it back |
| A pot's ingredients corrected later | Only the difference moves in household stock, and never more goes back than that pot took out. Units that don't convert, and things not kept in stock, are left alone |
| A meal's steps changed or moved | Each keeps its own photo. Someone removing a step while another person edits it only loses its photo |
| A pot removed | Its ingredients aren't put back in stock, and the screen says so |
| Two trips on one day | The review shows both. Prices are compared with an earlier day, never with the other trip |
| An item rated, then taken off the trip | Its rating stops showing on lists, and comes back if the item does |
| A photo lost to weak signal | The trip, item or meal is saved anyway, and the screen says to add the photo again |
| A trip corrected after stocking | Stock isn't changed silently; the screen says to adjust it |
| Invited to a household while having one | Both are kept, and the name at the top of the page switches between them |
| Switched household on another device | The app checks again whenever it comes back into view, since a login has one household open at a time |
| An invitation opened on the wrong account | It says which address it is for, and offers to sign out |
| A market or item renamed or removed | Old trips keep the name they were saved with |

## Choices and limits

- Item and cooking step photos are shrunk on the device to 1000 px JPEGs, which also drops their location, and kept in the database. Only someone who may see trips can open an item's, and anyone in the household can open a step's. One each.
- No Firebase or live sockets: Google sign-in uses Google's own button, and the unread count refreshes each minute.
- No automated tests, as requested.
- The app needs a connection to open. Only Market Mode ticks survive losing it.
