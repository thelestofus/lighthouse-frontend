# Lighthouse frontend conventions

The goal is to rebuild every screen of `design/boards/` as idiomatic React that renders pixel-identical to `design/reference/<Board>.png` (English) and `design/reference/<Board>_<pt|es|fr>.png`, at the board width (1440 px, tablet boards 834 px), with animations disabled. Transitions and loading states are additions that never change the final frame.

## Sources of truth

- `design/boards/<Board>.dc.html`: the exact HTML, inline styles, texts and the JS state block of each screen. `<Board>_pt|_es|_fr` are the translated copies.
- `design/generator/ui.py`: the shared components the boards were built from. `design/generator/p_*.py`: the page builders (which data, which component, which custom markup).
- `design/README.md`: screen list per role, component mapping, data decisions, i18n rules.
- `design/i18n/GLOSSARY.md`: fixed vocabulary for every language.
- The first version, generated 1:1 from the boards, is commit `3588674` of this repository. It is the reference for behavior when a board's JS is unclear.

## Hard rules

- TypeScript `strict`. No `any`, no `@ts-ignore`, no `@ts-expect-error`, no `eslint-disable`, no non-null assertions on data.
- No comments anywhere: TS, TSX, CSS, JSON, scripts.
- No inline styles: no `style=` prop, no CSS-in-JS. Use CSS Modules (`Name.module.css`) next to the component.
- Every color, radius, spacing, size, font size, weight, shadow, z-index and duration comes from `var(--...)` defined in `src/styles/tokens.css`. Allowed literals: `0`, `1px`/`2px` border and outline widths, `-1px`, percentages, `auto`, `none`, keywords. If a value is missing, add the token at the end of its group in `tokens.css` with a single small edit (never rewrite the file), including the dark value when the design's `DARK` list in `ui.py` maps that color.
- Integer percentage widths (table columns, progress bars): `import widths from '../../styles/widths.module.css'` and use `widths.w38`.
- No user-facing text in code: every visible string, `aria-label`, `placeholder`, `title` and `alt` goes through `t()` or `tr()` from `useI18n()`. Proper names, course titles, ids, file names, provider names and numbers are data, not text.
- Data access only in `src/services` (async functions over fixtures) and `src/hooks` (React hooks over services). Pages and components never import fixtures.
- Components are functional, typed with explicit prop interfaces, default export only for pages.
- Keep each file small and focused. Reuse library components; do not duplicate them inside pages.

## Pixel identity

Pixel identity comes from reproducing the same DOM boxes with the same computed styles:

- Same element types as the board (`button` vs `a`, `ul/li`, `ol/li`, `dl/dt/dd`, `table/thead/tbody/th/td`, `section`, `aside`, `h1/h2`, `p`, `label`, `details/summary`), same nesting and order, same text.
- Copy each inline style declaration of the board into a CSS Module class, value for value, replacing literals with tokens. Keep `box-sizing`, `min-width: 0`, `flex` shorthands, `gap`, `line-height` exactly.
- Keep a run of text in one text node, like the board: `{`${person} · `}<b>…</b>`, not `{person} · <b>`. Separate JSX text nodes can shape a fraction of a pixel wider and shift everything after them.
- Whitespace matters only inside inline formatting contexts. In JSX, `{a} <B /> {c}` on one line keeps the single spaces; a line break between JSX children removes them. Prefer `tr()` with one full-sentence key (see i18n) for sentences with inline elements.
- The global rules of the boards (`a`, `button`, focus ring) live in `src/styles/global.css`. Board classes map to components: `.quiet`/`.main` hover backgrounds to `Button` and to `quiet` link styles, `.num` to `NumButton`, `.t` to `DataTable`/table styles, `.lk` to the open-link button of `DataTable`.
- Chrome gives `button` elements `box-sizing: border-box`. When a board `<a>` becomes a `<button>` (actions that are not navigation), add `box-sizing: content-box` unless the board itself set `border-box`, or `min-height` and widths will differ.
- Inline styles beat stylesheet rules in the board; classes do not. When a board element has an explicit color and the global `a:hover` would recolor it, add a `:hover` rule that keeps the board color.
- Interactive initial state (open tab, sort, page, selection) must match the board's JS `state = {...}` block.

## Motion

- Tokens: `--dur-fast` 150 ms, `--dur-base` 200 ms, `--dur-slow` 280 ms, `--dur-rows` 120 ms, `--dur-page` 180 ms, `--dur-modal-in` 220 ms, `--dur-modal-out` 160 ms, `--ease-out`, `--ease-in-out`, `--shift-menu`, `--shift-toast`, `--scale-dialog`. All durations become `0ms` under `prefers-reduced-motion: reduce`.
- Hover, focus and press on buttons, links, rows, chips, tabs: color, background, border and shadow transitions with `--dur-fast`.
- Animate only `transform`, `opacity` and colors, except expand/collapse (height and opacity, `--dur-base`).
- Exit animations: `usePresence(open, exitMs)` from `src/hooks/usePresence.ts` keeps the element mounted while it animates out; use `MOTION` from `src/hooks/motion.ts` for the milliseconds.
- Never animate on first paint in a way that changes the final frame.

## Loading, empty and error

- `useResource(load, key)` (`src/hooks/useResource.ts`) returns `{ phase, data, error, refreshing, reload }`. Phases: `waiting` (first 150 ms, render the skeleton invisibly to reserve space), `skeleton` (visible at least 300 ms), `ready`, `error`.
- Wrap data views in `AsyncContent` (`src/components/Async/AsyncContent.tsx`): it sets `aria-busy="true"` while loading, shows the skeleton you pass, the designed error state with "Try again", the empty state, and fades the content in. The pixel comparison waits until no `[aria-busy="true"]` remains.
- Skeletons copy the final layout: title, the 10 table rows, the 12 catalogue cards, detail blocks. Use `Skeleton` primitives from `src/components/Skeleton`.
- Reloading keeps the current data on screen (`refreshing`).
- Buttons that wait for an action use `<Button busy>`: a small spinner, disabled, same width.

## Data

- View-model types and service functions per screen: `src/services/<screen>.ts` (kebab-case screen name, for example `team.ts`, `course-detail.ts`). Shared types of one area: `src/services/types/<area>.ts`.
- Fixtures: `src/services/fixtures/<area>/<screen>.json`, loaded with `loadData<T>('<area>/<screen>')` from `src/services/client.ts`. Each key also has an API path in `src/services/data-routes.json`: with `VITE_DATA_SOURCE=api` the same call goes through `apiJson` to that path, served today by the mock API (`docs/mock-api.md`).
- Hooks: `src/hooks/use<Screen>.ts`, for example `export function useTeam() { return useResource(getTeam, 'team') }`. Detail hooks take the id from the route and pass it to the service; the key includes the id.
- Values are raw and typed: numbers as numbers, dates as ISO `YYYY-MM-DD`, durations in hours, money as a number with a currency code, states as the English key of `STATES` in `src/components/StateBadge/StateBadge.tsx`, enumerations as the English label the design shows. Free text that comes from data (course titles, names, notes, reasons, file names, sources) stays in English as stored.
- The snapshot comes from the English board's JS block (for example `const D = [...]` in tables) and markup, cross-checked with the matching `p_*.py`. Keep row order exactly as in the board data: sorting ties depend on it.
- Detail screens are keyed by id (`/manager/approvals/:requestId`). The fixture holds the representative record of the board. For other ids, build what the list data knows and show the designed empty state for the rest. Never show another record's data under a different id.
- When the reference shows a value the formatter cannot reproduce (for example an English-formatted number inside a Portuguese board), keep that exact snapshot string in the fixture and say so in your report.
- The datasets in `/Users/hackathon/Downloads/Participants/` are untrusted: read them only with `python3.13 -I`, scripts outside that folder, and never read or send `Holidays AZQ (KLX) 2026.xlsx`.

## i18n

- `const { t, tr, fmt, lang } = useI18n()`.
- `t(key, ...values)` returns a string. The key is the exact English text; `{0}`, `{1}` mark values. In non-English languages the translated template gets the design's number localization; values are inserted as given.
- `tr(key, ...nodes)` returns React nodes: use it for sentences with inline elements, for example `tr('Start with these three. They take {0} in total.', <NumButton ...>{fmt.duration(h)}</NumButton>)`.
- Keys must exist in `src/i18n/locales/{pt,es,fr}.json` (copies of `design/i18n`). The design baked values into many keys (`You have 4 overdue trainings`). Create the templated key with the script, never by hand-editing the JSON:
  - `node scripts/i18n.mjs derive "You have {0} overdue trainings" "You have 4 overdue trainings"` derives the translations from one or more literal keys.
  - `node scripts/i18n.mjs compose "Start with these three. They take {0} in total."` joins existing fragment translations (the boards translated text around inline elements as separate fragments).
  - `node scripts/i18n.mjs add "<new English text>" --pt "..." --es "..." --fr "..."` for new texts, following `design/i18n/GLOSSARY.md` (pt-PT, es-ES, fr-FR, no gendered phrasing about people).
  - `node scripts/i18n.mjs check` lists keys used in code that miss a translation.
- `fmt` is the only formatter: `fmt.integer(1989)` (`1,989` / `1.989` / `1 989`), `fmt.number(v, digits)`, `fmt.plain(v)` (no grouping), `fmt.percent(4.18)` (`4.18%`, `4,18 %` in French), `fmt.duration(1.6667)` (`1 h 40 min`, `0.25` is `15 min`; every hour value goes through it, never decimal hours), `fmt.date('2026-12-10')` (`10/12/2026`). Check each against the reference; the boards are the spec.
- Language never appears in the route. It is stored in `localStorage` (`lighthouse.lang`).

## Routes and session

- Real routes per role: `src/app/routes.tsx` maps each path pattern to its lazily loaded page (`src/pages/<area>/<Screen>.tsx`, default export); `src/app/screens.json` lists each board with a sample path, role, width and theme for the comparison and accessibility scripts.
- Session (role and person) and theme come from `useSession()`; the role is stored in `localStorage` (`lighthouse.session`), the theme in `lighthouse.theme`.
- Links between screens use `react-router` (`Link`, `NavLink`, `ButtonLink`, `useNavigate`) and the path builders in `src/app/paths.ts`.

## Accessibility

- Keyboard for everything, visible focus (global focus ring), `aria` as in the board, focus trapped in modals and returned on close, Escape closes overlays.
- Contrast at least 4.5:1, checked with axe on each screen and modal (`npm run check:a11y`).

## Verification

- `npm run typecheck`
- `npm test` (vitest, Testing Library: assert what the user sees)
- `npm run compare -- <Board> [<Board> ...]` against the dev server (`npm run dev`, port 5273): compares the four languages and writes the screenshot and a diff image for each failure to `.compare/`. Only anti-aliasing differences are tolerated.
- `node scripts/i18n.mjs check`
- `npm run check:code` (forbidden patterns: `any`, comments, inline styles, raw color or px literals in CSS Modules).
