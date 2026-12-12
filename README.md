# Lighthouse frontend

React 19, TypeScript (strict) and Vite. The screens reproduce the approved design in `../design/` pixel for pixel, in English, Portuguese (pt-PT), Spanish (es-ES) and French (fr-FR).

## Run

```sh
npm install
npm run dev          # http://127.0.0.1:5273
```

`npm run dev:mock` starts the same app reading its data from a local mock API, through the HTTP client and proxy used for the real backends. `npm run dev:real` reads the Compliance screens from the real service and logs in through Keycloak (`docs/mock-api.md`).

The app opens on `/sign-in`. Each demo session (Employee, Manager, Training, Finance) opens the home of its role. The language menu stores the choice in `localStorage`; the user menu switches role, toggles the dark theme and signs out. Add `?latency=900` to any URL to see the loading skeletons.

## Login

`VITE_AUTH_MODE` chooses the session source:

- `demo` (default): the four demo sessions, no server needed.
- `keycloak`: the local Keycloak of `../docs/lighthouse-contratos.md` (Authorization Code with PKCE, role from the token). Copy `.env.example` to `.env.local` and run `VITE_AUTH_MODE=keycloak npm run dev`. Passwords never live in this repository.

`src/services/api.ts` is the API client (bearer token, `X-Correlation-Id`, `application/problem+json` errors). The dev server proxies `/api/compliance` to port 8081 and `/api/learning` to port 8082 (override with `LIGHTHOUSE_COMPLIANCE_URL` and `LIGHTHOUSE_LEARNING_URL`). By default the screens read the snapshot fixtures in `src/services/fixtures/`; with `VITE_DATA_SOURCE=api` every service calls the API path listed in `src/services/data-routes.json`, served today by the mock API in `mock/server.ts`.

## Checks

```sh
npm run typecheck
npm test                       # vitest and Testing Library
npm run compare -- Main Team   # pixel comparison with ../design/reference, four languages
npm run check:a11y             # axe, WCAG 2 A and AA
npm run check:code             # no any, comments, inline styles or raw values in CSS Modules
node scripts/i18n.mjs check    # every text key has pt, es and fr
npm run build
```

`npm run compare` needs the dev server running. Without board names it compares all 43 boards in the four languages. Failures leave the screenshot and a diff image in `.compare/`.

## Structure

- `src/app`: routes per role (`routes.tsx`, `paths.ts`, `screens.json`), layouts and guards.
- `src/components`: the component library built from `../design/generator/ui.py` (AppShell, DataTable, Modal, Drawer, Tabs, Button, form fields, StateBadge, Toast, EmptyState, Skeleton, EvidencePanel, AIAnswer and the rest).
- `src/pages/<area>`: one component per screen; it only composes the screen.
- `src/services`: data access (`loadData` reads a fixture or calls the API) and the API client; `src/hooks`: React hooks over the services.
- `mock/server.ts`: the mock API (plain Node, no dependencies), run with `npm run mock`.
- `src/i18n`: one dictionary per language (`locales/*.json`, key = English text) and the provider with `t`, `tr` and the formatter.
- `src/lib`: formatting, sorting and pure logic.
- `src/session`: session, role and theme.
- `src/styles/tokens.css`: every color, radius, spacing, size and motion duration, with the dark theme.

The rules for code, styles, motion, loading states, data and i18n are in `docs/conventions.md`.
