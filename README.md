# LiAlvaro T-Shirt Printing (Astro)

Custom apparel site for LiAlvaro. Local day-to-day workflow is Vite/Astro (`npm run dev`).

**Current work branch (cloud + local):** `cursor/stage-6-design-studio-ba6a`. Use that branch for Design Studio — not `master` (production) and not the live site until Stage 6 is merged/deployed. See `AGENTS.md` for the reset commands.

## Model (locked)

- **Store** lists designs from **vendors**.
- **LiAlvaro fulfills** every store order (owner POD — no Printful/Printify).
- After fulfillment, **vendors receive their cut** (tracked as payouts).
- **Design Studio** = customer-ready-to-order path; other custom work uses the **quote modal**.

See `docs/OWNER_LOCKS.md`.

## Commands

| Command | Action |
| --- | --- |
| `npm install` | Install dependencies (Node `>=22.12.0`) |
| `npm run dev` | Local app at http://localhost:4321 |
| `npm run build` | Production build → `./dist/` |
| `npx wrangler d1 migrations apply lialvaro-commerce --local` | Apply D1 migrations locally |
| `npm run check:content` | Banned phrases, TODOs, and unconfirmed claims |
| `npm run test:e2e` | Playwright: pages, axe, login, reorder, store checkout |
| `npm run test:load` | Small parallel checkout-session check against local |

## Owner-editable data

- `src/data/claims.json` — public claims
- `src/data/catalog.seed.json` — vendors + designs until D1 is populated
- `src/data/pricing.json` — vendor cut defaults, shipping estimate, tax
- `src/data/same-day.json` — ZIP allowlist + cutoff
- `src/data/site.json` — brand contact defaults
- `src/data/stores.json` — client store slugs, vendor, and markup

## Secrets

| Name | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe Checkout |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature verify |
| `RESEND_API_KEY` | Order emails |
| `ORDER_NOTIFICATION_EMAIL` | Owner inbox. This address is the only one that can open `/admin/`. |
| `AUTH_SECRET` | Signs magic-link and session cookies. Required in production. |
| `TURNSTILE_SECRET_KEY` | Verifies quote and sign-in submissions. Required in production. |
| `TURNSTILE_SITE_KEY` | Public Turnstile widget key, rendered into those forms. |

Set the same names with `wrangler secret put` before a production deploy. Do not commit `.dev.vars`. Without `TURNSTILE_SECRET_KEY`, production quote and sign-in requests fail closed. Local dev skips Turnstile until both keys are set.

### Turnstile site key is baked in at build time

`/request-quote/` and `/contact/` are prerendered. They read `TURNSTILE_SITE_KEY` while `npm run build` runs (from the environment or `.dev.vars`). If that key is missing, the built HTML omits the `cf-turnstile` widget and production quote and contact forms cannot be verified.

`/account/` is server-rendered. Its widget appears when the Worker can read `TURNSTILE_SITE_KEY` at request time, so that name must also be a Worker secret.

`npm run build` checks the prerendered HTML only when `REQUIRE_TURNSTILE=1`. CI does not set that flag, so a build without the key still succeeds. `npm run deploy` does not set it by itself; export it for a production build:

```bash
REQUIRE_TURNSTILE=1 npm run build
npm run deploy
```

The check script is `scripts/check-turnstile-build.mjs`. It fails the build when the flag is set and `/request-quote/` or `/contact/` HTML has no `cf-turnstile` widget.

Apply `migrations/0002_members.sql`, `migrations/0003_broker_quotes.sql`, and `migrations/0004_blank_apparel.sql` to the remote D1 database as part of that deploy. Local apply does not update production. `0004` adds unprinted blanks and an `orders.fulfillment` column (`ship` or `pickup`). Apply it before the Worker that writes `fulfillment` is deployed.

D1 binding: `DB` in `wrangler.jsonc` (replace placeholder `database_id` before deploy).
