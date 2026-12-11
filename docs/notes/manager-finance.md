# Manager and Finance data layer (phase 1)

Files: `src/services/{team,person-detail,approvals,approval-detail,finance-approvals,finance-request-detail,manager-actions}.ts`, `src/services/types/{manager,finance}.ts`, fixtures in `src/services/fixtures/{manager,finance}/`, hooks `useTeam`, `useManagerActions`, `usePersonDetail(personId)`, `useApprovals`, `useApprovalDetail(requestId)`, `useFinanceApprovals`, `useFinanceRequestDetail(requestId)`.

Shared: `manager-actions` holds the remind, recommend and assign modal data (course options, reference date `2026-12-10` for the target-date check, the team reminder message). Team and PersonDetail both use it through `useManagerActions`.

Money is `{ amount, currency }`; there is no money formatter: render `${fmt.integer(amount)} ${currency}`. Dates are ISO, durations hours, states are `STATES` keys. Texts shown with a state badge label that differs from the key (`Waiting for you`, `Pending validation`) are in `status` / `stateLabel`.

Texts stored as English sentences in fixtures (`Obligation.explanation`, `Obligation.source`, `EvidenceNote.how`, `rejectReasons`, `teamReminderMessage`, justification): the literal key exists in the locale files, call `t(text)`. `node scripts/i18n.mjs check` cannot see these dynamic calls.

## Team
- Hook `useTeam()` returns `Team`: `rows` (56, board order), `stateCounts` (NC 53, AR 1, C 1, U 1, chip order), `fastest` (8 rows), `summary`, `manager`.
- Keys: `{0} of {1} direct reports are Non-Compliant.`, `Next due {0}`, `{0} people selected` (1 selected uses `1 person selected`), `Remind these {0} people`, `Remind the {0} fastest`, `{0} also has one course with no duration in the catalogue.`, `Answering as Manager · {0} direct reports · reference date {1}`, `{0} h each`, `{0} to {1} h each`, `under {0} h each`, `Sum of the catalogue duration of every overdue obligation of the {0} Non-Compliant direct reports. {1} obligations have no duration and are not counted.`, `Non-Compliant direct reports whose overdue trainings add up to less than {0} hours, using catalogue durations.`, toasts `Reminder sent to {0}. Recorded in the audit trail.`, `{0} recommended to {1}.`, `{0} assigned to {1}, due {2}.`. Modal intros already exist as `...to {0}.` keys. `{0} people` exists (toast target, evidence lines).
- Initial state: sort `time` ascending (key below), page 0, no search, no filters, no selection, no panel, modal closed, target `eight`, recCourse `C00125`, asgCourse `C00017`, date empty.
- Sub heading is fragments, as in the board: `t('{0} of {1} ...')` + `<NumButton>8</NumButton>` + `t('can be compliant with less than 2 hours each, and the whole team needs')` + `<NumButton>218 h</NumButton>` + `.` (218 h is `fmt.integer(round(total))` + ` h`). Week answer: `<NumButton>8 people</NumButton>` + fragment `can be compliant with less than 2 hours each. Four need only SI MOOC SECURITY - PASS, which takes 1 h 08 min.`.
- Custom markup (builder `p_mgr.py`): `chip()` (state filter chips with counts, `aria-pressed`, toggles the State filter), `bulk` (sticky selection bar), `NAMES` list in the three modals, `action_modals()`, `toast_x()`, `week_ans` card with "Remind these 8 people". Evidence panels `eight` (list of `fastest` with `fmt.hours` + ` + 1 missing`), `hours` (`summary.hoursGroups`).
- Row display rules: time to finish = `fmt.duration(overdueHours)` + ` + 1 missing` when `missingDurations > 0` for Non-Compliant, else `Nothing overdue`; business unit null shows `missing`; oldest overdue null shows `None`; empty `nextDue` shows nothing. Sort keys of the board: time `k` = hours (+0.001 when something is missing) for NC, 900 At Risk, 950 Compliant, 990 other; business unit nulls last (`~`); oldest overdue nulls last. Overdue filter buckets: `0`, `1`, `2-5`, `6+`.
- Formatter gaps: evidence lines `2.8000 h each`, `4.0500 h each`, `6.3000 to 6.5500 h each` are English-formatted in all boards (pt shows `2.8000 h cada`): pass `createFormatter('en').number(v, 4)` as the value, not `fmt`.
- Open: the `{0} people` target label in the toast stays untranslated in the PT board (`3 people`); keys are correct here, so the page will differ from that quirk only in a toast.

## PersonDetail and OutsideTeam (route `/manager/team/:personId`)
- Hook `usePersonDetail(personId)` returns `PersonDetailView`, discriminated by `kind`: `direct-report` (`person` team row, `detail` or null for every direct report other than `adriana.esteves.00279`, `manager`, `referenceDate`) or `outside-team` (`personName`, `directReports`, `manager`). Render OutsideTeam for `outside-team`. For a direct report without `detail`, show the header from `person` and the designed empty state for the sections.
- `outside` (the sample path) resolves to Diogo Iglesias from `outside-team.json`; any other unknown id gets a name derived from the id.
- Keys: `{0} trainings overdue and {1} due in {2} days. The three shortest take` (render text, then `<NumButton>1 h 40 min</NumButton>` and `.`), `{0} obligations: {1} completed, {2} overdue, {3} At Risk, {4} Compliant` (counts from `obligations`), `You have {0} overdue trainings. Start with {1}, {2} and {3}: {4} in total.` (reminder message, titles of `recoveryPlan` rank 1 to 3, `fmt.duration(shortestThreeHours)`), `Due in {0} days`, `On {0}`, `Reference date {0}`, `Renews {0}`, `Course · {0} · sent {1}`, `Approved {0}`, `Waiting since {0}`.
- Initial state: obligations table sort `st` ascending, page 0, no filters, panel none, `pick: 'o12'`, plus the same modal state as Team. The "Where this deadline comes from" panel shows the picked obligation.
- Custom markup: `plan_row()` (numbered badge, dashed badge for rank null), `doc_page()` certificate preview in a modal, `req055` card with `steps()`, `dhead()` header with right-side action buttons. Step texts: done `Approved {date}`, now `Waiting since {date}`, skip with cost 0 `Not needed, the course is free`.
- Open: a different direct report has no obligations, certificates or requests in the data; the page decides the empty copy.

## Approvals
- Hook `useApprovals()`: `rows` (9, board order), `waiting` 2, `decided` 7, `oldestWaitingSince`.
- Keys: `{0} requests wait for you, the oldest since {1}. {2} more from the team are past the Manager step.`, `For {0} days`, `Manager approved {0}`, `Training rejected {0}`, `Finance approved {0}`, `{0} · duration missing`, `{0} · renews {1}`.
- Initial state: tab `wait` (counts: Waiting for you 2, Decided 7, All 9), sort `sent` ascending, page 0. The tab filters `bucket`; search and filters operate on the tab rows. Status cell: `waitingDays` gives `For {0} days`, otherwise `lastDecision` picks one of the three keys. Source line: course `provider · fmt.duration` or `duration missing`; certification `provider · renews {id}`. Evidence button opens `document` (quote or certificate modal); aria-label `View {fileName}`.
- Custom markup: `tabbar()` (pressed buttons with count pills), quote and certificate `doc_page()` modals.
- Open: singular wording (`1 request waits`, `For 1 day`) is not designed.

## ApprovalDetail
- Hook `useApprovalDetail(requestId)` returns `ApprovalDetailView | null` (null: not a request of the team, show the empty state). `detail` is set only for R088; other ids give `request` only. `requester` is the team row for the side card; `reachesFinance` is cost above 0.
- Keys: `{0} approved. It moves to Training.`, `{0} rejected. {1} is notified.`, `Approve {0}?`, `Reject {0}?`, `{0} goes to Training next, then to Finance because it costs {1}.`, `Rejecting ends the request. Training and Finance do not review it, and {0} is notified.`, `Write a reason. {0} sees it.`, `Written by {0} on {1}`, `Attached by {0} to {1} on {2}.`, `{0} · {1} · {2} · sent {3}`, `Mandatory, due {0}`, `PDF · quote for {0} · added {1}`, `{0} · {1} · {2} · free`, `You · waiting since {0}`, `You · {0}`, `You approved on {0}`, `You rejected on {0}`, `Waiting since {0}`.
- Initial state: `dec` empty (pending), reason empty, no modal, no toast. Pending steps: Manager now (`You · waiting since {waitingSince}`), Training locked `After you approve`, Finance locked `After Training · paid request`. Approved: Manager done `You · {decisionDate}`, Training now `Waiting since {decisionDate}`. Rejected: Manager no `You · {decisionDate}`, Training and Finance skip `Not needed after a rejection`. History after a decision adds `Approved by the Manager` or `Rejected by the Manager: {reason}` with `{approver} · {decisionDate}`.
- Rejection requires a non-empty reason (error `Write a reason. {0} sees it.`); the three `rejectReasons` fill the field. Panels `price`, `assign`, `act` come from `evidence`.
- Custom markup: brief card with AI tag, `alts` list, blockquote justification, `dhead()` header.

## Finance
- Hook `useFinanceApprovals()`: `rows` (20, req ascending), `decidedApproved`, `decidedTotal`, `decidedDates`, `inbox`.
- Keys: `Nothing waits for Finance today. {0} paid requests were approved on {1}, {2} in total.`, `{0} paid requests are with Training and {1} with Managers. Each one reaches Finance after Training approves it.`, `{0} paid`, `{0} paid requests with a Finance decision`.
- Initial state: sort `req` ascending, page 0, no search, no filter (business unit options sorted case-insensitively from the rows).
- Formatter gap: the total is `3,000 EUR` in all four boards (English format): pass `createFormatter('en').integer(3000) + ' EUR'` as `{2}`.
- Custom markup: `inbox()` dashed empty state with the chip list `Managers`, `Training`, `Finance` (aria-label `Where paid requests are now`).
- Open: the `between {0} and {1}` variant of the heading (several decision dates) is not designed and has no key.

## FinanceRequestDetail
- Hook `useFinanceRequestDetail(requestId)` returns `{ row, detail } | null`; null when Finance never decided it. `detail` exists only for R006; for the other 19 the row gives header, amount, business unit, requested (none), approved date; the rest is the empty state. Never invent the manager date.
- Keys: `{0} · {1} · {2} · approved by Finance on {3}`, `From the request, sent {0}`, `CostEUR of {0} in the catalogue. Request {1} asks {2}.`, `Training_Catalogue.csv, row {0}, {1}`, `Training_Requests.csv, row {0}, {1}`, `Approved {0}`. History lines are `{t(role)} · {approvalRef} · {date}`; the first history item is the requester `{person} · {sent}` with `Request sent`.
- Initial state: panel `price` closed, no modals.
- Cost centre null shows `missing` plus the note `The request file has no cost centre.`.
