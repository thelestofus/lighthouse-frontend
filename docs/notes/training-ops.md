# Training operations data layer (phase 1)

Services in `src/services/{dashboard,sync,imports,rules,audit,quality,acceptance,acceptance-detail}.ts`, types in `src/services/types/training-ops.ts`, fixtures in `src/services/fixtures/training/`, hooks `useDashboard`, `useSync`, `useImports`, `useRules`, `useAudit`, `useQuality`, `useAcceptance`, `useAcceptanceDetail(caseId)`.

Rule used everywhere: structured numbers and dates are raw; descriptive sentences stay as English text in the fixture and go through `t(text)`, because the literal key exists in every locale and `t` localizes the numbers inside it. Sentences that embed raw values use the templated keys listed per screen.

## Quirk: English-formatted numbers in pt, es and fr boards

Checked by diffing the JS data of each translated board against the English one.

Visible in the initial frame (the formatter cannot reproduce them; render with `createFormatter('en')` in every language):
- Dashboard tiles: Implementation rate `50.00%`, Individual participations `1,416`.
- Dashboard counts line: `1,192` (Non-Compliant).
- Dashboard business unit table: every rate (`7.10%`, `0.00%`, ...) and the AZQORE hours cell `1,615 h`. Other hour cells are plain, so `fmt.duration` is the same.
- Imports files table, page 1 (sorted by file name in the active language): rows read and accepted of "Previous IFCAM directory", `1,155`. The IFCAM extract (`3,870`, `3,837`) and the HR export (`2,360`) show the same quirk when they are on the page. The Second import column is localized (`1.155 ignorados`).

Only inside panels, modals or after an action (not in the initial frame):
- Dashboard KPI panel: big values and evidence rows (`677.2125 h`, `0.5435 h`, `1,246`, `1,729`, `1,192`, `4.18%`, `7.10%`), BU panel `hx` (`583.4167 h`).
- Sync results: cause count `1,100` (the Sync initial frame is the `ready` step).

Localized correctly everywhere else: headline sentences, `1.729 registos` tile, coverage line, Sync ready inputs, Diagnostics raw values such as `Tempo despendido (min): 1.249`.

Fixtures keep raw numbers, so the exact snapshot is `createFormatter('en')` applied to those fields.

## Dashboard

- Initial state: panel none, scope `all`, open KPI `comp`, business unit `CACIB`, filter text empty, no "miss" message; table search empty, sort `hoursPerNonCompliant` ascending, page 0, page size 16 (nulls last).
- Tiles in order: req, impl, rate, hours, avg, dist, part, then the status tile (heading "Training status, " + NumButton with `{0} records`, four StateBadge counts). `comp` has no tile; the panel opens for it by default key.
- Tile values: `hours` and `avg` use `fmt.duration` (`677 h`, `33 min`; CACIB `154 h`, `50 min`); the panel big value also uses `fmt.duration`. Evidence rows use `fmt.number(value, digits)` for counts and `fmt.duration` when `digits > 0` (hours).
- Headline per scope: `scopes[scope].headline`. All: keys `{0} of employees are compliant`, CACIB: `{0} of CACIB employees are compliant`. Subtitle uses `{0} of {1} people. Clearing everyone takes {2}.` with `fmt.duration(hoursToClear)`. "Also {0}." wraps `{0} of obligations ({1} of {2}). By course, the rate goes from {3} to {4}` (all, `courseRate` set) or `{0} of training obligations ({1} of {2})` (CACIB, `courseRate` null).
- Custom markup not in ui.py (`p_trn_misc.py`): `nlbar` (filter in your own words, chips, `Try:` pill), `tile`, `status_tile`, `counts`, `kpi_p`, `bu_p`. `scopeFromText` implements the board rule: any text with "cacib" selects the CACIB scope and sets the table search to `CACIB`; other text shows the "I could not turn that into a filter" status.
- Key list created: `{0} of employees are compliant`, `{0} of CACIB employees are compliant`, `{0} of {1} people. Clearing everyone takes {2}.`, `{0} of obligations ({1} of {2}). By course, the rate goes from {3} to {4}`, `{0} of training obligations ({1} of {2})`, `{0} records`, `{0} of {1}` (business unit "13 of 183").
- Static texts with baked dates (literal keys exist): `Interval: 01/01/2026 – 10/12/2026`, `Interval 01/01/2026 – 10/12/2026 · reference date 10/12/2026`, `Coverage: ... {0} records have missing hours.` (key already templated). The CACIB variants of KPI texts only exist as English text in the fixture; their translations exist only when the same text appears elsewhere (not verified for every CACIB narrative).
- Open question: the BU name `Unknown` is translated by the board (`Desconhecido`); `t('Unknown')` should be checked.

## Sync

- Initial state: step `ready`, line panel `lineId` = the I9000028 PositionTitle change, exception modal `x2`; table sort `externalId` asc, page size 8; exceptions table sort `people` desc, page size 10.
- Run: one step in the board, `Comparing {0} directory rows with HR…`, bar fixed at 60 percent, 1200 ms, then `done`. No finer steps exist in the board.
- Keys created: `{0} · {1} rows`, `{0} · {1} scenarios`, `Comparing {0} directory rows with HR…`, `{0} people kept, {1} added, {2} removed`, `Most of the {0} field changes come from one cause: real job titles.`, `{0} field changes in total. The table lists sample rows. Select a field to see where the value came from.`, `Previous directory, {0}`, `HR export, {0}`, `Change Report row · reference date {0}`. Existing: `{0} people`, `{0} unmatched rows`.
- Custom markup: `counter` tiles, `cause_rows` (toggle buttons with `aria-pressed`), `line_p` panel, `cols_grid` and download modals (`dir_m`, `rep_m`), `exc_m`.
- Causes (1,989) versus field changes (1,980) kept as in the board. The cause filter toggles on click and filters the field changes table by the cause title.
- Aggregate field changes have `externalId` text such as `15 rows` (translated as a literal key). The legacy sort mixes numbers and text for this column; reproduce only if the initial order of the done step must match (not in the initial frame).
- `rule` is the text `None` for most rows and is not translated in any language.
- Download facts are English text pairs; `Field changes` is the number 1980.

## Imports

- Initial state: file modal `f2`, diagnostic `g0`, no upload; files table sort by title asc (sorted on the translated title, so order differs per language), page size 8; diagnostics sort by type asc (translated), page size 8.
- Dataset and status filters: `importFileStatus(file)` gives `All rows accepted` or `Has unmatched rows`.
- Keys created: `{0} files loaded, {1} rows need a person`, `{0} new, {1} skipped`, `{0} rows` (panel big value). Existing: `{0} unmatched rows`.
- Diagnostics `row` is `null` where the board says `missing`; show `t('missing')`.
- Custom markup: `fileatt`-free; modals `file_m`, `diag_m`, `upload_m`, unresolved panel built with `ev()`.
- Diagnostic text values (`raw`, `rule`, `next`) are English text with baked numbers; use `t(text)`.

## Rules

- Initial state: date index 1 (15/12/2026), saved date index 0, parameters at defaults, notifications `When a status changes`, nothing saved or restored, no error.
- Previews by date index; 10/12 shows only the saved-date text, 15/12 and 16/12 use the keys `{0} obligations`, `{0} people move from Compliant to At Risk. The employee rate stays {1}.`, `All {0} belong to ...`, `were due on {0} and become Non-Compliant. {1} more become At Risk.`, `and {0} more`, `Compared with {0}`, and the two impact texts `Compared with {0}: ...` used in the save modal.
- Validation: `isWholeNumberText`. Change lists in the modals join `value unit → value unit` with translated units.
- Custom markup: `timebox`, `arrow`, `fl_rows`, `pf` (parameter form), `chlist`.
- Open question: the 15/12 NumButton fragment `enter their warning window ...` should be checked against `compose` of existing fragments; it was not created by hand.

## Audit

- Initial state: entry `a0`, sort `date` desc (ties keep fixture order), page size 10, export modal closed.
- `period` is stored (relative to 11/12/2026). Change column: `before → after`, or only `after` when `before` is `Not applicable`. Actor subtitle is `actorNote ?? role`; modal note is `actorNote ?? 'Recorded with the person who acted.'`.
- Time shows `dd/mm/yyyy hh:mm` when `time` is set, otherwise the date only. Key used: `{0} entries` (existing).

## Quality

- Static screen. Keys created: `{0} of {1} answers matched the dashboard`. Subtitle `The other 2 failed validation, were regenerated and then matched. 24 attacks tried, 24 stopped.` stays as a literal key (values repeat, so no template). Seconds render as `fmt.number(v, 1)` plus ` s`; cost as `US$ ` plus `fmt.number(0.05, 2)`.

## Acceptance

- Initial state: sort `id` asc, page size 10, report modal closed. Roles are arrays; `All roles` is the four roles in order Employee, Manager, Training, Finance. `summarizeCases` gives 17/14/1/2.
- Keys created: `{0} of {1} acceptance cases passed`, `{0} failed and {1} were not executed. Every case ran on the test copy.`, `One row for every acceptance case, {0} in total. The case results are sample results from the test copy of {1}.`.
- Area `Compliance` has no translation in the boards.

## AcceptanceDetail

- Fixture holds AT03. `getAcceptanceDetail(id)` returns `{ summary, detail }`; other known ids give `detail: null` (designed empty state), unknown ids give `null`.
- Initial state: no modal, toast hidden (shown 2500 ms after a download).
- Keys created: `Training · test copy`, `Pedro Almeida Luar · Training` (history actors; the board baked actor and date into one key).
- Custom markup: `fileatt`, `csvprev`, `gwt` rows, `reason` card.
- Open question: heading `{0} · Mandatory acceptance test · role used: {1}` exists only as the AT03 literal.
