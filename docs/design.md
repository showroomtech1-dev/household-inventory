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
5. **Run low:** stock reaching its minimum, or being marked almost finished, raises one alert and one suggestion.

## Architecture

```
client  page/component -> hook -> endpoint -> transport (axios)
server  route -> controller -> service -> repository -> PostgreSQL
```

- The API is under `/api/v1` and always answers `{ success, message, statusCode, data, errors, meta }`.
- Each request works for one household, taken from the signed-in session and never from the request.
- Creating a trip or a list accepts an `Idempotency-Key`, so a retry on a bad connection can't save twice.
- Sessions use a short access token and a rotating refresh token. Passwords are hashed with bcrypt, and email codes expire.
- Background jobs run inside the API. Database locks stop two copies doing the same job.

## Database

One schema, `household_inventory`, with foreign keys and check constraints. Every household record carries `household_id`.

| Area | Tables |
| --- | --- |
| Accounts | `users`, `households`, `user_sessions`, `auth_codes` |
| Catalogue | `items`, `item_categories`, `markets` |
| Meals | `meals`, `meal_ingredients` |
| Shopping | `shopping_lists`, `shopping_list_items`, `shopping_trips`, `shopping_trip_items`, `shopping_trip_corrections` |
| Prices | `price_history` |
| Stock | `household_inventories`, `inventory_transactions` |
| Alerts | `notifications`, `notification_preferences`, `notification_deliveries`, `shopping_reminders` |
| Retries | `idempotency_keys` |

## AI help

- `AiService` is the only way to a model. It picks the key, calls the provider, checks the answer against a schema, retries once if it can't be used, records the use and takes the tokens.
- **Which key:** a person's own before the shared one, and a key pinned to the task before the one in use.
- **Backups:** if a model is out of quota or busy, the starred models of the same owner take over in order. A person's key never falls back to the shared one, or the other way round. With nothing starred there is no backup.
- **Keys** are sealed with AES-256-GCM and tied to their owner and provider. Only the last four characters are ever sent out, and removing a key erases it.
- **Tokens** are counted on the shared key only. Each change to a balance is written with a ledger row in one transaction, and a failed answer costs nothing.
- **What is sent:** what the person typed or photographed, the form they are filling in, and the names of the household's items. Receipts also send market names. Prices, stock, names and emails are not sent.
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
| A trip corrected after stocking | Stock isn't changed silently; the screen says to adjust it |
| A market or item renamed or removed | Old trips keep the name they were saved with |

## Choices and limits

- One person signs in per household. Shared access isn't built.
- No Firebase or live sockets: Google sign-in uses Google's own button, and the unread count refreshes each minute.
- No automated tests, as requested.
- The app needs a connection to open. Only Market Mode ticks survive losing it.
