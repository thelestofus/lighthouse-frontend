# Employee records: data layer notes

Screens: Catalogue, CourseDetail, Requests, RequestDetail, Certifications, CertificationDetail. Builders: `design/generator/p_emp2.py` (Catalogue, CourseDetail), `p_emp3.py` (the other four).

## Files

- Types: `src/services/types/employee-records.ts`.
- Services: `src/services/{catalogue,course-detail,requests,request-detail,certifications,certification-detail}.ts`, each with a `.test.ts` next to it.
- Fixtures: `src/services/fixtures/employee/*.json`.
- Hooks: `useCatalogue()`, `useCourseDetail(courseId)`, `useRequests()`, `useRequestDetail(requestId)`, `useCertifications()`, `useCertificationDetail(certificateId)`.

Detail services return `null` for an id the data does not know; the page shows the designed empty state. `getCourseDetail` builds any catalogue course from its row (`record: null`, `similar: []`, `providerContentId`/`externalUrl` null) and only `C00175` has the personal record. Requests and certificates have one record each, so any other id is `null`.

`PROVIDER_LABELS` (types file) maps the raw provider key to the display name (`LinkedIn` to `LinkedIn Learning`). Proper names are not translated.

`FactValue` (`string | number | {date} | {percent}`) is used by evidence lines and the evidence big number: a number renders with `fmt.integer`, `{date}` with `fmt.date`, `{percent}` with `fmt.percent(v, 0)` (board shows `0%`), a string with `t()` (state words and `Mandatory` are keys; ids such as `A0175` fall through).

Evidence `how`, `sources`, line labels, `description.text` and history `what` are English snapshot strings that embed dates and ids. The boards translate them as whole literal keys, so the page calls `t(text)` on them; they are not templated.

`referenceDate` (`2026-12-10`) is stored in each fixture that prints "today" (`Reference date`, cancel date, renewal sent date, upload date).

## Catalogue

- Hook data: `Catalogue` (`courses` in board order, `providers` in first-seen order `IFCAM, LinkedIn, Pluralsight`, `categories` sorted, `pageSize` 12, `suggestions`, `exampleQuery`).
- `durationMinutes(course)` (services/catalogue.ts) gives the integer minutes the board's `m` field used; the filter buckets and the "Shortest first" sort work on it. `durationHours` is `null` when missing (286 courses), shown as `missing`, never 0.
- Initial state: query empty, provider/category/duration filters empty, sort `title`, page 0, no suggestions open, highlighted option -1.
- Sort `title`: `localeCompare(..., 'en', {sensitivity: 'base'})` on the title with leading non-letter/digit characters stripped, then id. `short`: missing durations last, then minutes, then title. Search folds accents and curly quotes; every word must be contained. AI mode: 4 or more words, no plain hit, matches `/secur|cyber|cloud/`; it lists only `suggestions`, sorted shortest first, with the `Why:` line. Autocomplete shows up to 6 titles where the folded query is a substring, starting-with first, then shorter titles first. This logic is page logic (phase 2, in `lib`).
- Keys created:
  - `{0} courses match`
  - `{0} courses from IFCAM, LinkedIn Learning and Pluralsight, all free.` (subtitle, 385 comes from `courses.length`)
  - `Page {0}` (pager `aria-label`, compose)
  - `Open in {0}`, `Enrol in {0}` (used by the detail screen too)
- Existing keys to use: `Showing {0}–{1} of {2}`, `Why: {0}`, `1 course matches`, `1 suggestion`, the duration filter labels, `Free`, `missing`.
- Custom markup not in ui.py (all in `p_emp2.py`): `search` (combobox with `listbox`, highlighted option shown as `a<b>b</b>c`), `try_row`, `filters_row` (the sort select hides in AI mode), `ai_note`, `card_loop` (cover + clamped 3-line title + meta line `provider · duration · cost`), `pager` with `cur_pg`/`num_pg`/`gap_pg`/`off_btn`/`ctl_btn` (page window: first, last, current +-1, first three when page < 3, last three when near the end, `…` for gaps), `none_state`.
- Formatter limits: the heading `N courses` and `N suggestions` are English in the pt, es and fr boards (the board JS was never translated; the reference PNGs show `385 courses` in Portuguese). Render `${fmt.integer(n)} courses` and `${n} suggestions` without `t()` to match. The `N courses match` and `1 suggestion` variants are translated. Cost: `Free` for 0, otherwise `${fmt.integer(c)} EUR` (no course in the data has a cost).
- Open questions: none.

## CourseDetail (`C00175`)

- Data: `CourseDetail { course, record, similar }`. `record` holds description and skills, obligation (A0175), timeline of three entries, progress, access, the two evidence panels, `overdueTrainings` 4, `manager`.
- Initial state: no panel open, `modal` none, `pick` = first similar course (`C00339`), `enDone` false, no enrolments. The enrol modal shows the picked course (cover, title, meta line) and, after confirming, `You are enrolled in {0}.`. Toast: none.
- Course facts: provider, category, duration (muted `missing` when null), cost `0 EUR`, course id, provider content id, `In the catalogue` = `Active`.
- Header: status badge `At Risk` (`obligation.status`), sub-line `{provider} · Mandatory, due in {daysLeft} days`.
- Keys created:
  - `{0} · Mandatory, due in {1} days`
  - `Skills in the {0} file`
  - `In {0} days`
  - `{0} days`
  - `Assignment {0}, assigned on {1}`
  - `At Risk since {0}. The duration is missing, so the short-course window applies.`
  - `{0} · Today`, `{0} · Due date`, `{0} · Overdue if not completed`
  - `{0} days left, and nothing is recorded yet.`
  - `It becomes Non-Compliant. You get an in-app notification, and {0}, your manager, sees it as overdue.`
  - `Your overall status is already Non-Compliant because {0} trainings are overdue.`
  - `Nothing is recorded for you on this course in the last {0} file, which covers {1} to {2}.`
  - `You cannot mark it here: completion comes from the provider file. It counts once Training imports a {0} file that shows it.`
  - `Lighthouse has no {0} licence record for you. Your only active platform is {1}, renewal {2}.`
  - `{0} rows for you`
- Existing keys to use: `Open it on {0} whenever you like.` exists only inside `It shows in My training as voluntary. Open it on {0} whenever you like.`; the timeline texts for `Due date` (`Last day to complete it. It is still At Risk, not overdue.`) are fixed sentences.
- Custom markup (`p_emp2.py`): `tile` (obligation tiles), `timeline` (the dotted vertical list with state badge), `sim_card` (similar course card with Enrol button / `Enrolled` badge), `mini` (112 px cover in the modal), `meta`. The progress bar is `prog(0, ...)` with a `num` button as label.
- Formatter limits: none. `fmt.duration(null)` is not defined; the page prints `missing` for null.
- Open questions: personal data of other courses (obligation, access, description) is not in any dataset or board, so they show only the course facts. Confirm that this is the desired empty state for those ids. The description of `C00175` is a generated text; it is stored in English and translated as a whole key.

## Requests

- Data: `RequestsData { requests, newRequest }`. A request has `steps` (Manager done with actor and date, Training now since date, Finance skipped), `currentStep`, `afterApprover` (for `after Adriana Ramos`), `statusLabel` (`Waiting for Training`, badge `Pending`), `costCentre` null (shown `Cost centre missing`).
- Initial state: table `rq`: no query, no sort (`rq_sort ''`, direction 1), page 0, no selection, no filters, page size 10; the modal is closed and all form fields are empty (`nr_*`). The table has no search box and no filters (`search=()`).
- New request modal: `catalogueTitles` (384 unique titles, sorted, the autocomplete pool: case-insensitive substring, not equal, up to 6) and `cataloguePriceEur`. In the catalogue or not changes the note under the field. Picking a title presets the cost to `0` when empty. Validation on submit: course required, cost a number >= 0, duration > 0, justification at least 10 characters, cost centre required. Cost above 0 shows the Finance note and the paid steps (Manager now, Training locked, Finance locked), otherwise Finance is skipped. Placeholders `4`, `0`, `For example CC-100` are UI text.
- Keys created:
  - `1 request, waiting for Training. {0} approved it on {1}.`
  - `In progress · {0} · sent {1}`
  - `{0} EUR · Cost centre missing`
  - `Waiting since {0}`
  - `after {0}`
  - `Request sent to {0}.`
  - `{0} reads this first.`
  - `In the catalogue. Catalogue price {0} EUR.`
- Custom markup (`p_emp3.py`): `PROG` (the in-progress card with `steps()` inside), `combo` (course combobox), `area` (textarea), `mini` (confirmation summary). Table columns use `dtable` with `kind='html'` cells for course link and current step.
- Formatter limits: none.
- Open questions: the heading says `1 request`; the page should pluralise from `requests.length` once there are more, no key exists for the plural.

## RequestDetail (`R055`)

- Data: `RequestDetail { request, employee, trainingOwner, referenceDate, catalogueCostEur, justification, attachments, attachmentPreset, history, cancelledHistory, cancelledLabel, cancelledState }`.
- Initial state: `cancelled` false, attachments empty (the board shows the `No attachment` empty state), no modal, upload flow at the file-pick step. The upload flow simulates `attachmentPreset` (`justification.pdf`, added on the reference date); the attachment preview modal builds from request data (`Justification`, course, `Request R055 from Adriana Esteves`, Cost, Sent). Cancelling swaps the badge to `cancelledLabel`/`cancelledState`, replaces the steps with the cancelled message and shows `cancelledHistory`. Actions (add attachment, cancel) show only while live.
- Keys created:
  - `{0} · sent {1} to {2}`
  - `Cancel request {0}?`
  - `Request {0} cancelled. Nobody has to decide on it anymore.`
  - `Attachment added to {0}.`
  - `You cancelled this request on {0}. It no longer waits for any step.`
  - `Written by {0} when sending the request`
  - `PDF · added {0}`
  - `Request {0} from {1}`
  - `Training and {0} will see it on this request.`
  - `Lighthouse · Request {0}`
- Reuse from Requests: `Waiting since {0}`.
- Missing: `Adriana Ramos and Training will stop seeing {0}. You can send a new request later.` has no literal key (the board splits it in fragments); phase 2 composes it with `compose` or `add`.
- Custom markup (`p_emp3.py`): `dhead` (header with status line above the h1), `dropzone`, `file_row`, `att_doc` (the paper preview), `blockquote` for the justification, `mini`.
- Formatter limits: none. Details `Cost centre` prints `missing` for null; `Finance step` prints `Not needed`.
- Open questions: none.

## Certifications

- Data: `CertificationsData { referenceDate, owner, certificates, renewalPreset }`. A certificate carries `daysSinceExpiry` (9), `state` `Pending`, `validationLabel` `Pending validation`, `evidenceRef`.
- Initial state: table `ct`: no query, no sort, page 0, no selection, no filters, no search box. Add modal at step `up` (drop zone), no validation errors shown (`ac_tried` false), renewal select preset `CERT055`. The attention card shows for the certificate that is expired and pending. `Choose a file` fills the review step from `renewalPreset` (name, issuer, obtained `05/12/2026`, expires `05/12/2028`, renews `CERT055`, file `certificate-renewal.pdf`). Validation: name and issuer required, dates valid `dd/mm/yyyy`, expiry after obtained. Done step shows a summary and a `Pending validation` badge. Evidence modal shows the certificate preview (kind `Certificate`, name, owner, issuer, obtained, expires).
- Keys created:
  - `{0} expired {1} days ago`
  - `expired {0} days ago`
  - `Expired {0} days ago`
  - `It expired on {0} and is still waiting for Training to validate it. Upload a renewal and link it to this certificate.`
  - `{0} · {1} · expired {2}` (renewal select option)
  - `{0} keeps counting until Training validates this renewal.`
- Custom markup (`p_emp3.py`): `attn` card, the `Expires` cell (date plus red note), `lab` (label with AI tag), `ac_review`, `dropzone`, `file_row`, `mini`.
- Formatter limits: none.
- Open questions: the board has no plural for `1 certificate, waiting for Training to validate it.` (key exists as a literal).

## CertificationDetail (`CERT055`)

- Data: `CertificationDetail { referenceDate, owner, certificate, evidenceNote, warningWindowDays, warningWindowStartsOn, renews, renewedBy, renewalFileName, history }`.
- Initial state: renewal modal at the drop zone (`rn_file` false, `rn_sent` false), evidence modal closed. After `Send renewal` the `Renewal waiting for validation` card appears (`{0} · sent {1} · replaces {2} once Training validates it`).
- History dates are `null` (the board prints `date missing`).
- Keys created:
  - `{0} · sent {1} · replaces {2} once Training validates it`
  - `It becomes an obligation. Because {0} has passed, it would show Non-Compliant.`
  - `A validated certificate shows At Risk from {0} days before expiry, which would have been {1}, until the expiry date.`
  - `{0}-day window`
  - `It will be linked to {0}. {1} keeps counting until Training validates the renewal.` (pass the id twice)
  - `Renewal sent to Training for validation, linked to {0}.`
  - `Lighthouse · Certificate {0}`
  - `date missing`
- Custom markup (`p_emp3.py`): `cblock` (three compliance blocks inside one card), `chain` card, `ev_att` attachment, `dhead`.
- Formatter limits: none.
- Open questions: `renews`/`renewedBy` are null for `CERT055` (board: `No earlier certificate linked`); the linked variants have no board.

## i18n summary

53 keys created: 49 derived, 1 composed (`Page {0}`), 3 added (`{0} courses match`, the renewal link sentence, `date missing`). `{0} courses` was derived and then removed on purpose: the boards keep that heading in English.
