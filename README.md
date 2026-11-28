# StockKart Admin Portal

The staff-only admin app for StockKart: admin sign-in and password flows, admin users, and the
plan tools (revenue MIS, referral operations, vouchers, sale campaigns, plans and add-ons).

It is a static single-page app: React 19, React Router 7 (framework mode, `ssr: false`), Vite,
TanStack Query, Zustand and Vitest. It talks to the StockKart API and has no server of its own.

## Requirements

- Node.js 20 or newer
- pnpm 9.8.0 (pinned in `package.json` as `packageManager`)

## Environment variables

| Variable         | Purpose                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------- |
| `VITE_API_URL`   | API base, including the `/api/v1` prefix. Defaults to `http://localhost:8080/api/v1`.                            |
| `VITE_BUILD_SHA` | Commit shown in `<meta name="build-sha">` so the live build can be checked. Defaults to `local`. Set by Netlify. |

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

## Deploying on Netlify

`netlify.toml` at the repo root holds the build settings:

- Base directory: empty (the repo root)
- Build command: `VITE_BUILD_SHA=$COMMIT_REF pnpm build`
- Publish directory: `build/client`
- Every path falls back to `/index.html` so the client router handles it

In the Netlify site settings, set `VITE_API_URL` to the API base for that environment. Then set
the API's `ADMIN_CLIENT_URL` to the site origin.

## CI

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests:
`pnpm install --frozen-lockfile`, typecheck, lint, test and build.
