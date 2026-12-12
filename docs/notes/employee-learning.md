# Employee learning screens: data layer notes

Scope: MyTraining (five tabs), Notifications, Assistant (Assistant, AssistantTablet, AssistantDark share one fixture). Builder: `design/generator/p_emp1.py`.

Files: `src/services/{my-training,notifications,assistant}.ts`, `src/services/types/employee-learning.ts`, `src/services/fixtures/employee/{my-training,notifications,assistant}.json`, `src/hooks/use{MyTraining,Notifications,Assistant}.ts`, tests next to the services (`employee-learning-i18n.test.ts` checks that every text key used by the fixtures exists in pt, es and fr).

## How values are encoded

- A plain string in a `Value` is verbatim data (course title, person, id, code): never translate it.
- `{ type: 'label', value }` is an English text key: render with `t(value)`.
- `{ type: 'template', template, values }`: render with `t(template, ...values.map(render))`; use `tr` when a value is an `evidence` link (a `NumButton` that opens the evidence panel `evidenceId`).
- Scalars: `date` is `fmt.date`, `duration` is `fmt.duration`, `hours` is `fmt.duration(hours)` (digits ignored), `percent` is `fmt.percent(value, 0)` (the board shows `60%`), `integer` is `fmt.integer`.
- Texts typed `string[]` (`Evidence.sources`, `AssistantAnswer.trace`), `note.text`, `note.lead` and `chips[].label` are English keys: render with `t()`.
- `Evidence.referenceDate` renders as `t('Reference date {0}', fmt.date(referenceDate))`, appended as the last source line.
- Evidence long prose (`how`) keeps the literal sentence of the board (dates baked in) because those keys exist in the locales; dates there are identical in every language.
- `durationHours: null` means the catalogue has no duration: render the muted `missing` span (`t('missing')`), not a formatted value.

## MyTraining

Board states: `MyTraining` (tab todo), `MyTrainingRecommended` (rec), `MyTrainingPath` (path), `MyTrainingCompleted` (done), `MyTrainingAccess` (acc). Same fixture, the route picks the tab.

Initial state (board JS): `view` by route, `panel: none`, `modal: ''`, `acc: {}` (no recommendation accepted), `toast: ''`, todo sorted by `due` ascending, completed sorted by `on` (completed date) descending, page 0, page size 10, no search, no selection. Both tables are rendered with `no_pager` (no footer, 6 and 3 rows). Tab pills show `tabs[].count`; a count of 0 renders no pill (Learning path and Platform access have none although they have content).

Data: heading `summary`; `todo` (order as the board, state column sorts by severity Non-Compliant, At Risk, Compliant); `recommendations` (both pending at load); `path` (LP001, 5 modules); `completed`; `access` (3 platforms); `openOnPlatformWithoutLicence` (note box under the access table); `evidence` (10 panels, ids used by `evidenceId`, `licenceEvidenceId`, `recordsEvidenceId`, path `evidenceId`).

Mandatory column rule for access rows: `total > 0 && completed > 0` shows `{0} completed, {1} open`; `completed == 0 && total > 0` shows `All open`; `total == 0` shows the muted `None`.

Derived keys created (24):

- `You have finished {0} of {1} trainings. {2} are overdue and {3} is due in {4} days.`
- `{0} · {1} complete` (pass the provider and `` `${percentComplete}%` ``)
- `Recommended by {0} on {1}`
- `Optional courses from your manager, {0}.`
- `· recommended by {0}` (modal meta: `provider · duration` then this)
- `Accept {0} recommendations?` (the singular `Accept 1 recommendation?` already existed)
- `{0} recommendations accepted. Your compliance does not change.`
- `1 recommendation accepted. Your compliance does not change.`
- `It is added to your training as an optional course from {0}.`
- `They are added to your training as optional courses from {0}.`
- `It is added to your training as an optional course from {0}. Your {1} mandatory trainings and your compliance do not change.`
- `{0} Your {1} mandatory trainings and your compliance do not change.` (accept all modal: first argument is the added-to-training sentence)
- `{0} · {1} mandatory modules · assigned {2} · due {3}`
- `· {0} of {1} mandatory modules completed`
- `The path is complete only when all {0} mandatory modules are complete. Each module counts once, even with several activities.`
- `Module {0} · {1} · Mandatory`
- `{0} completed mandatory modules divided by {1} mandatory modules, times 100. Each module counts once. Optional modules do not change the denominator.` (used by the `lp` evidence)
- `Yes · {0} records`
- `{0} records`
- `{0} completed, {1} open`
- `{0} of your open trainings are on LinkedIn Learning, where no licence record exists for you.`
- `Last access {0}`
- `Reference date {0}`
- `{0} to {1}` (evidence registration period)

Custom markup not in `ui.py` (functions in `p_emp1.py`): `tablist`/`pill` (tabs with count pill), `intro` (note line plus optional right button, 44 px min height), `plain_table`/`cell`/`sub`/`miss` (the recommendations, path and access tables, `class="t"` styles without sorting), `rec_row` (state `Not Started` with label `Not accepted`, or `Approved` with label `Accepted`; button `Accept`, then `Open`), `note_box` (icon + text, used three times), `lp_body` (progress card with 8 px bar at 60%), `acc_modal`/`all_modal` (modals `acc`, `accall`), `toast_x` (fixed toast, dismiss button), `contained` (adds `position: relative` to the table wrapper).

Formatter limits and board quirks:

- `{0} · {1} complete` in French: the board shows `IFCAM · 0% terminé` (no space before `%`); `fmt.percent` would add one, so pass `` `${n}%` `` and not `fmt.percent`.
- Accept-all toast in pt and fr shows the English plural `2 recommendations` followed by the translated singular ending (board JS quirk). The new key renders it fully translated; it is not in any reference frame.
- Initial frames show no modal and no toast, so the interactive keys are not pixel-checked.

## Notifications

Initial state (board JS): `filter: 'all'`, `read: {}` (stored as `[]`), no modal, no toast. Unread flag per item in `items[].unread` (n1 to n4). Count of unread = `countUnread(items, read)` (4 at load). Items keep board order.

Rendering rule: `date · kind` as `t('{0} · {1}', fmt.date(date), t(kind))`; badge is `StateBadge` with `badge.label` translated when not null; the `Mark as read` button exists only for unread items (aria-label `t('Mark as read: {0}', renderedTitle)`); `Open` aria-label is `openLabel`. `target` gives the screen and id for the path builder (`MyTrainingRecommended` has no id).

Derived keys created (19, including shared ones):

- `{0} recommended {1} courses for you`
- `{0} is overdue`
- `Your {0} expired`
- `{0} is due on {1}`
- `{0} approved your request {1}. It now waits for Training.`
- `New mandatory training: {0}, due {1}`
- `Open request {0}`
- `Mark as read: {0}`
- `Mark {0} notifications as read?` (singular `Mark 1 notification as read?` exists)
- `{0} notifications marked as read.`
- `1 notification marked as read.`
- `{0} unread.` (see open questions)
- `All ({0})`
- `Unread ({0})`
- `Recommendation`, `Compliance change` (kind labels; `Certificate`, `Request`, `Assignment` existed)
- `{0} · {1}`

Custom markup: `note_item` (row with unread dot or 8 px spacer, bold or regular link, `Unread` screen-reader text, fixed 150 px badge column, 230 px actions column), `seg` (segmented control `All (n)` and `Unread (n)`, `aria-pressed`), `mark_all` (`Mark all as read` button, replaced by a disabled copy when nothing is unread), `none_` (empty state `No unread notifications` with `Show all`), `all_m` modal, `toast_x`.

Sub line: `t('{0} unread.')` for n > 1, `1 unread.` for 1, `All read.` for 0, then a space and `Shown in the app only. No email is sent.`

## Assistant

Initial state (board JS): `view: 'why'` (shown question and answer, chip `why` pressed), `planned: false`, no panel, no modal. `answers.down.question` is the same text as `why` on purpose (the board repeats the bubble). The Confirm card (`Add the 3 trainings to your plan`) only appears with topic `why`. After confirming: `planned` true, the card shows `Added to your plan` and `Open My training`.

Data: `sinceLastVisit` (3 templated lines), `chips` (order as the board), `answers` per topic (blocks in order; `plan` block is the numbered list `{i}. {title}` with the `duration` right aligned and no wrap), `plan` (modal contents), `evidence` (`date`, `hours`, `req`, opened by `evidence` links).

Derived keys created (13):

- `Three of your trainings were due on {0}. The rule is your entry date, {1}, plus 30 days, because IFCAM has no registration end for them.`
- `This is the fastest way back to compliance. It takes {0} and clears 3 of your 4 overdue trainings:`
- `Request R055 is for Media update: From text-to-image to 3D and beyond. It costs 0 EUR. Adriana Ramos approved it on {0} and it now waits for Training.`
- `{0} · 3 trainings`
- `They are the fastest way back to compliance: {0} in total.`
- `{0} became At Risk on {1}. It is due on {2}.`
- `Your certificate expired on {0}.`
- `{0} became overdue on {1}.`
- `Since your last visit on {0}`
- `They stay mandatory with the same due date, {0}. Nothing else changes.`
- `Add {0} trainings to your plan?`
- `Add the {0} trainings to your plan`
- `Confirm: add the {0} trainings to your plan`
- `Answering as {0} · {1} · reference date {2}` and `{0} · test copy` (scope line; pass `t('Employee')`, the person and the date)

Custom markup: `bubble` (right aligned question), `ans` (paragraphs of 18 px, optional `details` `How I got this`, scope line), `note_box` (inj and down notes; the inj note has a bold lead), `chip` (pill, `aria-pressed`, selected chip gets a teal border and `#eef4f6` fill), `card_` (confirm card with `role="status"` success), `since` (grey box with a list), `plan` modal, `composer` footer (`Ask anything about your training`, from `ui.py`). Tablet (834 px) and Dark use the same fixture and markup.

## Open questions

- `4 unread.`: the translated boards keep the plural count in English (`4 unread.` in pt, es and fr; only `1 unread.` and `All read.` are translated). The key `{0} unread.` I created translates it, and its French text is the singular `{0} non lue.`. To match the references pixel for pixel, render the plural as the English literal, or decide to translate it (then the French key needs a plural form). Do not use the key until this is decided.
- Keys that embed fixed numbers on purpose because the boards do (`clears 3 of your 4 overdue trainings`, `{0} · 3 trainings`): they only hold for this representative record.
- The `inj` note text keeps the HTML entity in the key (`other people&#39;s records`), because that is how the existing locale key is stored. Pass it unescaped to the DOM as text with the entity decoded, or ask for a clean key.
- Course titles with `&` or `'` are stored raw in the fixtures (the board HTML escapes them). Keys that embed titles (`Open <title>`, `Accept <title>`, `View <title>`) are not templated: build the aria-labels from `t('Open')` plus the title if keys like `Open {0}` are wanted, or add them with the script in phase 2.
- Tab counts for Learning path and Platform access are 0 (no pill) in the board although the tabs have content; kept as in the board.

## Phase 2 (pages)

- Pages: `src/pages/employee/{MyTraining,Notifications,Assistant}.tsx` with helpers in `src/pages/employee/{training,notifications,assistant,learning}/`. `learning/useRenderValue.tsx` renders the typed `Value` union (labels through `t`, templates through `t`/`tr`, evidence links as `NumButton`); `learning/EvidenceBody.tsx` renders an `Evidence` in `EvidencePanel`.
- Compare: all 5 MyTraining boards, Assistant, AssistantTablet, AssistantDark and Notifications are identical in en, pt, es and fr (a 1 px anti-aliasing difference shows up at random on Assistant).
- Key `{0} unread` (not `{0} unread.`): the boards show the plural count in English in every language, so the three locales hold the English text without the period, and the page appends `.`. The earlier key `{0} unread.` is unused.
- Library additions: `AnswerParagraph` exported from `components/Assistant/AIAnswer.tsx`; tokens `--radius-4`, `--space-9`, `--shadow-segment` (with its dark value).
- Keys added in phase 2: `Open {0}`, `Accept {0}`, `None` (English in every language, as in the boards), `{0} unread`.
- The composer on Assistant has no submit action (the boards are canned answers): `onSubmit` does nothing.
