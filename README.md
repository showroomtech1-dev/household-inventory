# HomeStock

Know what's at home, plan what to buy, and see what you paid last time. HomeStock covers a household's meals, cooked food, shopping lists, stock, markets and prices, and works as an installable phone app.

| Part | Stack | Hosted on |
| --- | --- | --- |
| `client/` | React 19, Vite, Tailwind 4, TanStack Query, PWA | Vercel |
| `server/` | Express 5, TypeORM, PostgreSQL, Zod | Render |

The design, database and business rules are explained in [docs/design.md](docs/design.md).

## Run it

You need Node 22 or newer.

```bash
npm install
npm --workspace server run migration:run   # creates the household_inventory schema and its tables
npm run dev                                # API on 4000, web app on 5173
```

Settings live in `server/.env` and `client/.env`. The `.env.example` beside each explains every one. The database is shared with another project, so everything here stays in its own schema, `household_inventory`; the server refuses to start with `public`.

| Command | Does |
| --- | --- |
| `npm run dev` | Runs both sides |
| `npm run build` | Type-checks and builds both |
| `npm run typecheck`, `npm run lint`, `npm run format:check` | The checks to pass before pushing |
| `npm --workspace server run email:test -- you@example.com` | Sends one real test email |

## Sharing a household

Open **Settings > Household** and choose **Invite**. Enter the person's email and pick a role: a **Manager** runs lists, stock, meals and trips, and a **Helper** adds to lists and shops from them. Only an **Owner** can invite people or change roles. If the email doesn't arrive, copy the link and send it yourself. [docs/design.md](docs/design.md) lists what each role can do.

## AI help

AI can fill in a meal from a sentence, split a pasted list into items, read a receipt photo into a shopping trip, and suggest how an item is usually sold (1 portion of meat, 2 derica of rice). It only fills in forms: nothing is saved until the person saves it. Without a key, everything else works as usual.

1. Set `AI_KEYS_SECRET` and `PLATFORM_ADMIN_EMAILS` in `server/.env`.
2. Sign in with one of those emails and open **Settings > AI**.
3. Under **Shared API keys**, add a key from Anthropic, OpenAI, Google Gemini or Ollama, and pick a model.
4. Give people AI tokens in the same place, yourself included. Everyone starts with none.

Anyone can add a key of their own instead. It is used before the shared one and never costs tokens.

## Deploy

### 1. API on Render

1. In Render choose **New > Blueprint** and pick this repository. It reads `render.yaml`.
2. Check `region` in that file first. It should be the one nearest the database, and can't be changed later.
3. Fill in what it asks for: `DATABASE_URL`, `GOOGLE_CLIENT_ID` and the email values from `server/.env`, `AI_KEYS_SECRET` (the same value as in `server/.env`) and `PLATFORM_ADMIN_EMAILS`, plus `CLIENT_URL` and `CORS_ORIGINS`, which are both the Vercel address with no trailing slash.
4. Migrations run each time it starts. The health check is `/api/v1/health`.

   When both sides change together, deploy the API first.

### 2. Web app on Vercel

1. Import the repository with **Root Directory** set to `client`.
2. Set `VITE_API_URL` to the Render address and `VITE_GOOGLE_CLIENT_ID` to the same ID as the API.
3. Set `VITE_CONTACT_EMAIL` to the address people should write to about their data. It is shown on the privacy page.
4. If the Render address isn't `https://homestock-api.onrender.com`, change it in the `connect-src` part of `client/vercel.json` too. Otherwise the browser blocks every API call.
5. Turn on **Analytics** for the project in Vercel, then deploy. Page addresses are stripped of IDs and invitation tokens before they are sent (`client/src/lib/analytics.ts`).

### 3. Google sign-in

In Google Cloud, open the OAuth client and add the Vercel address and `http://localhost:5173` under **Authorised JavaScript origins**.

### Render's free plan

- It blocks the SMTP ports, so `render.yaml` sends email through the Apps Script address (`EMAIL_SCRIPT_URL`). Gmail SMTP works on paid plans.
- It sleeps after about 15 minutes without visitors, and the first visit then takes up to a minute. Reminders and stale-list alerts due while it sleeps go out when it wakes. A paid plan avoids this.
