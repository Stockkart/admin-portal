# StockKart Admin Portal

The staff-only admin app for StockKart: admin sign-in and password flows, admin users, and the
plan tools (revenue MIS, referral operations, vouchers, sale campaigns, plans and add-ons), plus the
broker network: admin screens to onboard and pay brokers, and the brokers' own pages under `/broker`.

It is a static single-page app: React 19, React Router 7 (framework mode, `ssr: false`), Vite,
TanStack Query, Zustand and Vitest. It talks to the StockKart API and has no server of its own.

## Requirements

- Node.js 20 or newer
- pnpm 9.8.0 (pinned in `package.json` as `packageManager`)

## Environment variables

| Variable         | Purpose                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`   | API base, including the `/api/v1` prefix. Defaults to `http://localhost:8080/api/v1`.                               |
| `VITE_BUILD_SHA` | Commit shown in `<meta name="build-sha">` so the live build can be checked. Defaults to `local`. Set by the deploy. |

Copy `.env.example` to `.env` for local development. Both are read at build time.

The API must allow this app's origin: set the API's `ADMIN_CLIENT_URL` to the site origin (for
local development, `http://localhost:4400`).

## Commands

```sh
pnpm install        # install dependencies
pnpm dev            # dev server on http://localhost:4400
pnpm typecheck      # react-router typegen + tsc
pnpm lint           # eslint
pnpm test           # vitest (once)
pnpm build          # production build into build/client
pnpm preview        # serve the production build on http://localhost:4500
```

## Layout

```
app/                  React Router app: root.tsx, routes.ts, styles.css
src/admin/            admin sign-in, password flows, admin users, layout and session guard
src/plan-admin/       plan tools: MIS, referrals, vouchers, campaigns, catalogue
src/broker-admin/     admin side of the broker network: brokers, tree, rules, move, sale reviews,
                      training, withdrawals, KYC changes (`/brokers`, `/broker-*`; `/broker-bank-changes` redirects)
src/broker/           the brokers' own app under `/broker`: sign-in, invite, profile and KYC, network,
                      vouchers, earnings, withdrawals
src/audit/            read-only audit pages: shops, transactions, wallet, users, with CSV export
src/shared/           code shared with the shop app (see below)
  ui-kit/             design system components, tokens and CSS modules
  api-client/         axios client, ApiError
  session/            auth and toast stores
  query/              QueryProvider, query key factory
  shell/              ThemeProvider and ToastProvider wiring
  contracts/, access/, schema/   shared types
public/               static files (logo)
```

Routes are declared in `app/routes.ts`. Tests sit beside their source as `<Source>.test.ts`.
Pure logic tests run in node; tests under a `ui/` folder run in jsdom.

## Two sessions, one site

Admins and brokers sign in separately on the same site and never share a session.

- Admin token: `stockkart_admin_token`, sent only to `/api/v1/admin/...` (the shared `apiClient`).
- Broker token: `stockkart.broker.token`, sent only to `/api/v1/broker/...` through its own client
  (`createApiClient` in `src/shared/api-client`, used by `src/broker/api/broker.api.ts`).
- A 401 on a broker call clears only the broker token and goes to `/broker/login`; a 401 on an admin
  call clears only the admin token. Neither signs the other out.
- Broker pages sit under `/broker` (public: `login`, `accept-invite`, `forgot-password`,
  `reset-password`). A broker who is not yet approved sees only `profile` and `awaiting-approval`.
  Admin nav items never show for a broker, and broker nav never shows for an admin.
- KYC and bank numbers are shown exactly as the API masks them. The admin "Reveal full numbers"
  action calls the API on click, shows the plain values in a dialog and keeps them out of the query
  cache; closing the dialog drops them.
- Submitted KYC is read-only. A broker changes it with a change request (profile page); an admin
  approves or rejects it on the KYC changes page. Only the changed fields are sent, and the four
  bank fields go together.

## Shared code

`src/shared/**`, `src/admin/**` and `src/plan-admin/**` were copied from the inventory-platform
monorepo at commit `8ca795514c66524748dca29e518b463ddb9e133f`. Only the files the admin app
actually imports were copied, and barrel `index.ts` files were trimmed to the exports it uses.
Imports keep their `@inventory-platform/*` names, resolved by `paths` in `tsconfig.json` and the
aliases in `aliases.ts`, so files stay comparable with their source.

Nothing is published as a package, so changes to the ui-kit, the API client, the shared
contracts or the plan admin types in inventory-platform must be mirrored here by hand (and the
other way round).

Rules carried over:

- Money and tax figures come from the API; the app does not compute them.
- No native `<select>`: use the ui-kit `Select` dropdown (enforced by eslint).
- Feature code uses ui-kit primitives rather than native HTML tags, and CSS modules live only in
  the ui-kit (enforced by eslint).

## Deploying on Cloudflare

The app is hosted on Cloudflare Workers as a static-assets Worker named `stockkart-admin`
(`wrangler.jsonc` at the repo root): Cloudflare serves `build/client` and answers every other
path with `index.html`, so the client router takes over. Response headers (immutable `/assets/*`,
`noindex`, `X-Frame-Options`) are in `public/_headers`. Static asset requests are free on the
Workers Free plan.

Every push to `main` runs `.github/workflows/release.yml`: typecheck, lint and test, then
`scripts/deploy/cloudflare-deploy.sh` builds with `VITE_BUILD_SHA=<commit>` and runs
`wrangler deploy`, and `scripts/deploy/verify-frontend.sh` waits until the site serves that
commit's `<meta name="build-sha">`. There is no staging and no approval step: merging is the
ship decision. The run summary shows the previous commit; to roll back, run **Release** manually
on `main` with `sha` set to it.

GitHub settings the workflow reads:

| Where                    | Name                    | Value                                                              |
| ------------------------ | ----------------------- | ------------------------------------------------------------------ |
| Repository variable      | `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id (Workers & Pages page)                       |
| Environment `production` | `CLOUDFLARE_API_TOKEN`  | Secret. API token from the "Edit Cloudflare Workers" template      |
| Environment `production` | `WEB_URL`               | Public URL, e.g. `https://stockkart-admin.<subdomain>.workers.dev` |
| Environment `production` | `VITE_API_URL`          | API base including `/api/v1`                                       |

Set the `production` environment's deployment branches to `main` only. The API must allow the
site's origin: set its `ADMIN_CLIENT_URL` to `WEB_URL`.

To deploy from a laptop: `pnpm install`, then with `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
and `VITE_API_URL` exported, `scripts/deploy/cloudflare-deploy.sh $(git rev-parse HEAD)`
(needs Node.js 22 or newer for Wrangler).

## CI

`.github/workflows/ci.yml` runs on pull requests: `pnpm install --frozen-lockfile`, typecheck,
lint, test and build. Pushes to `main` are checked by `release.yml` before deploying.
