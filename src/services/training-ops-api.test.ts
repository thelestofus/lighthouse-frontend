import fs from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

function sample(name: string): unknown {
  return JSON.parse(fs.readFileSync(`mock/samples/training-ops/${name}`, 'utf8'))
}

interface Answer {
  status?: number
  body: unknown
}

type Answers = Record<string, Answer>

function stubFetch(answers: Answers) {
  const spy = vi.fn(async (path: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${path}`
    const answer = answers[key]
    if (!answer) throw new Error(`Unexpected call ${key}`)
    return new Response(JSON.stringify(answer.body), { status: answer.status ?? 200, headers: { 'Content-Type': 'application/json' } })
  })
  vi.stubGlobal('fetch', spy)
  return spy
}

function calls(spy: ReturnType<typeof stubFetch>): string[] {
  return spy.mock.calls.map(([path, init]) => `${(init as RequestInit | undefined)?.method ?? 'GET'} ${path}`)
}

async function load<T>(module: () => Promise<T>): Promise<T> {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  return module()
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

const batch = sample('batch.json') as { id: string; files: { id: string }[] }
const diagnostics = sample('diagnostics.json') as { items: unknown[] }
const BATCH = `/api/compliance/imports/${batch.id}`
const summary = { items: [{ id: batch.id, status: 'COMPLETED', filesTotal: 20, filesProcessed: 20 }], page: 0, size: 1, totalItems: 1, totalPages: 1 }
const diagnosticPage = { items: diagnostics.items, page: 0, size: 200, totalItems: diagnostics.items.length, totalPages: 1 }
const emptyPage = { items: [], page: 0, size: 200, totalItems: 0, totalPages: 0 }

const UNMATCHED = `GET ${BATCH}/unmatched?page=0&size=200`
const IFCAM_FILE = '20261118_Extract_IFCAM - Copia.csv'

function unmatchedRow(rowNumber: number, status: 'UNRESOLVED' | 'CONFLICT', sourceEmail: string | null) {
  return { fileId: 'f-ifcam', fileName: IFCAM_FILE, rowNumber, status, provider: 'IFCAM', sourceEmail, contentId: 'FOR-3154', contentName: 'Sanctions', activityDate: '2026-03-27', observedHours: 0.55, completed: true }
}

const unmatchedRows = [1127, 1128, 1129, 1589, 1590, 1591].map((row, index) => unmatchedRow(row, index === 5 ? 'CONFLICT' : 'UNRESOLVED', index === 4 ? null : 'helena.example@example.invalid'))
const unmatchedPage = { items: unmatchedRows, page: 0, size: 200, totalItems: unmatchedRows.length, totalPages: 1 }

describe('imports in api mode', () => {
  it('opens the latest batch with its files and diagnostics', async () => {
    const spy = stubFetch({
      'GET /api/compliance/imports?page=0&size=1': { body: summary },
      [`GET ${BATCH}`]: { body: batch },
      [`GET ${BATCH}/diagnostics?severity=ERROR&page=0&size=200`]: { body: emptyPage },
      [`GET ${BATCH}/diagnostics?severity=WARNING&page=0&size=200`]: { body: diagnosticPage },
      [UNMATCHED]: { body: emptyPage },
    })
    const { getImports } = await load(() => import('./imports'))
    const data = await getImports()
    expect(calls(spy)).toHaveLength(5)
    expect(data.files).toHaveLength(20)
    expect(data.files[0]).toMatchObject({ title: 'IFCAM activity extract', dataset: 'Reference', rowsRead: 3870, unmatched: 33, secondImport: { added: 0, skipped: 3870 } })
    expect(data.diagnostics).toHaveLength(20)
    expect(data.diagnostics[0]).toMatchObject({ type: 'Ambiguous number', row: 527, raw: '1,249', outcome: 'Read as thousands' })
    expect(data.unresolved).toMatchObject({ count: 33, file: IFCAM_FILE })
    expect(data.initial).toEqual({ fileId: batch.files[0].id, diagnosticId: String(data.diagnostics[0].id) })
  })

  it('lists the rows that match nobody as unresolved people with a masked email', async () => {
    stubFetch({
      'GET /api/compliance/imports?page=0&size=1': { body: summary },
      [`GET ${BATCH}`]: { body: batch },
      [`GET ${BATCH}/diagnostics?severity=ERROR&page=0&size=200`]: { body: emptyPage },
      [`GET ${BATCH}/diagnostics?severity=WARNING&page=0&size=200`]: { body: diagnosticPage },
      [UNMATCHED]: { body: unmatchedPage },
    })
    const { getImports } = await load(() => import('./imports'))
    const data = await getImports()
    const unresolved = data.diagnostics.filter((item) => item.type === 'Unresolved person')
    expect(data.diagnostics).toHaveLength(26)
    expect(unresolved.map((item) => item.row)).toEqual([1127, 1128, 1129, 1589, 1590, 1591])
    expect(unresolved[0]).toMatchObject({ file: IFCAM_FILE, raw: 'Email address: {0} (masked), not found in HR', rawValues: ['hel***'], outcome: 'Unresolved' })
    expect(unresolved[0].activity).toEqual({ courseId: 'FOR-3154', course: 'Sanctions', date: '2026-03-27', hours: 0.55, completed: true })
    expect(unresolved[4].rawValues).toEqual(['—'])
    expect(unresolved[5].raw).toBe('Email address: {0} (masked), matches more than one person in HR')
    expect(JSON.stringify(data)).not.toContain('helena.example')
    expect(data.unresolved).toMatchObject({ count: 33, file: IFCAM_FILE, sampleRows: [1127, 1128, 1129, 1589, 1590], moreRows: 28 })
  })

  it('keeps the overview when the service does not list unmatched rows yet', async () => {
    const problem = { title: 'Not Found', status: 404, detail: 'No static resource', instance: '/x', correlationId: 'c' }
    stubFetch({
      'GET /api/compliance/imports?page=0&size=1': { body: summary },
      [`GET ${BATCH}`]: { body: batch },
      [`GET ${BATCH}/diagnostics?severity=ERROR&page=0&size=200`]: { body: emptyPage },
      [`GET ${BATCH}/diagnostics?severity=WARNING&page=0&size=200`]: { body: diagnosticPage },
      [UNMATCHED]: { status: 404, body: problem },
    })
    const { getImports } = await load(() => import('./imports'))
    const data = await getImports()
    expect(data.diagnostics).toHaveLength(20)
    expect(data.unresolved).toMatchObject({ count: 33, sampleRows: [], moreRows: 33 })
  })

  it('reads every page of diagnostics', async () => {
    const twoPages = { ...diagnosticPage, totalPages: 2 }
    const spy = stubFetch({
      'GET /api/compliance/imports?page=0&size=1': { body: summary },
      [`GET ${BATCH}`]: { body: batch },
      [`GET ${BATCH}/diagnostics?severity=ERROR&page=0&size=200`]: { body: emptyPage },
      [`GET ${BATCH}/diagnostics?severity=WARNING&page=0&size=200`]: { body: twoPages },
      [`GET ${BATCH}/diagnostics?severity=WARNING&page=1&size=200`]: { body: { ...twoPages, page: 1, items: [] } },
      [UNMATCHED]: { body: emptyPage },
    })
    const { getImports } = await load(() => import('./imports'))
    await getImports()
    expect(calls(spy)).toContain(`GET ${BATCH}/diagnostics?severity=WARNING&page=1&size=200`)
  })

  it('returns an empty overview when no batch exists', async () => {
    stubFetch({ 'GET /api/compliance/imports?page=0&size=1': { body: { ...summary, items: [], totalItems: 0 } } })
    const { getImports } = await load(() => import('./imports'))
    expect(await getImports()).toMatchObject({ files: [], diagnostics: [], unresolved: { count: 0 } })
  })

  it('uploads one files part per file and returns the queued progress', async () => {
    const spy = stubFetch({ 'POST /api/compliance/imports': { status: 202, body: { id: 'b1', status: 'QUEUED', filesTotal: 2, filesProcessed: 0 } } })
    const { startImport } = await load(() => import('./imports'))
    const progress = await startImport([new File(['a'], 'a.csv'), new File(['b'], 'b.xlsx')])
    expect(progress).toEqual({ batchId: 'b1', status: 'QUEUED', filesTotal: 2, filesProcessed: 0 })
    const body = (spy.mock.calls[0][1] as RequestInit).body as FormData
    expect(body.getAll('files')).toHaveLength(2)
  })

  it('maps the polled batch to a determinate progress', async () => {
    stubFetch({ 'GET /api/compliance/imports/b1': { body: { id: 'b1', status: 'RUNNING', filesTotal: 4, filesProcessed: 1 } } })
    const { getImportProgress } = await load(() => import('./imports'))
    expect(await getImportProgress('b1')).toEqual({ batchId: 'b1', status: 'RUNNING', filesTotal: 4, filesProcessed: 1 })
  })

  it('raises the upload errors with their kind', async () => {
    const problem = { title: 'Payload Too Large', status: 413, detail: 'too large', instance: '/api/compliance/imports', correlationId: 'c' }
    stubFetch({ 'POST /api/compliance/imports': { status: 413, body: problem } })
    const { startImport } = await load(() => import('./imports'))
    await expect(startImport([new File(['a'], 'a.csv')])).rejects.toMatchObject({ status: 413, kind: 'tooLarge' })
  })
})

describe('audit in api mode', () => {
  it('maps the entries, reading every page', async () => {
    const audit = sample('audit.json') as { referenceDate: string; entries: { id: string }[] }
    const first = { ...audit, entries: audit.entries.slice(0, 10), page: 0, size: 50, totalPages: 2 }
    const second = { ...audit, entries: audit.entries.slice(10), page: 1, size: 50, totalPages: 2 }
    const spy = stubFetch({ 'GET /api/compliance/audit?page=0&size=50': { body: first }, 'GET /api/compliance/audit?page=1&size=50': { body: second } })
    const { getAudit } = await load(() => import('./audit'))
    const data = await getAudit()
    expect(calls(spy)).toHaveLength(2)
    expect(data.entries).toHaveLength(16)
    expect(data.referenceDate).toBe('2026-12-12')
    expect(data.entries[0]).toMatchObject({ eventType: 'Calculation run', role: 'System', sourceFile: 'Lighthouse, rules', period: 'Last 7 days', sourcePeriod: '2026-01-01/2026-12-10' })
    const requested = data.entries.find((entry) => entry.eventType === 'Import requested')
    expect(requested).toMatchObject({ eventValues: [20], role: 'Training', period: 'Last 7 days', sourcePeriod: '2026-09-30/2026-10-31, 2026-10-01/2026-10-31' })
    expect(requested?.sourceFile).toContain('KLx360_Employee_ 18 Nov 2026 15_15.xlsx')
    expect(requested?.sourceFile).not.toBe('Lighthouse, imports')
    expect(data.initial.entryId).toBe(data.entries[0].id)
  })

  it('shows the changed rule parameters of a scenario event', async () => {
    const entry = {
      id: 'e1',
      date: '2026-12-10',
      time: '10:00',
      actor: 'pedro',
      role: 'Training',
      eventType: 'SCENARIO_PARAMETERS_CHANGED',
      targetType: 'SCENARIO',
      targetId: 's1',
      outcome: 'success',
      before: null,
      after: null,
      details: { old: JSON.stringify({ shortCourseMaxHours: 20 }), new: JSON.stringify({ shortCourseMaxHours: 25 }) },
    }
    stubFetch({ 'GET /api/compliance/audit?page=0&size=50': { body: { referenceDate: '2026-12-12', entries: [entry], page: 0, size: 50, totalItems: 1, totalPages: 1 } } })
    const { getAudit } = await load(() => import('./audit'))
    const { entries } = await getAudit()
    expect(entries[0]).toMatchObject({ eventType: 'Rules changed', before: '20', after: '25', sourceRow: 'Short or long course boundary', period: 'Last 7 days', sourcePeriod: null })
  })
})

describe('rules in api mode', () => {
  const scenarios = sample('scenarios.json') as { id: string; kind: string; parameters: Record<string, unknown> }[]
  const withChange = { parametersChangedBy: null, parametersChangedAt: null }
  const baseline = { ...scenarios[0], ...withChange }
  const first = { ...baseline, id: 'copy-1', name: 'Test copy 1', kind: 'SIMULATION' }
  const second = { ...baseline, id: 'copy-2', name: 'Test copy 2', kind: 'SIMULATION' }
  const settings = { transitionFrequency: 'IMMEDIATE', changedBy: null, changedAt: null, defaultTransitionFrequency: 'IMMEDIATE' }
  const SCENARIOS = 'GET /api/compliance/scenarios'
  const SETTINGS = '/api/learning/notification-settings'
  const bodyOf = (spy: ReturnType<typeof stubFetch>, index: number) => JSON.parse((spy.mock.calls[index][1] as RequestInit).body as string)

  afterEach(() => window.localStorage.clear())

  it('shows the parameters of the baseline when no test copy is selected', async () => {
    stubFetch({ [SCENARIOS]: { body: [baseline, first] }, [`GET ${SETTINGS}`]: { body: settings } })
    const { getRules } = await load(() => import('./rules'))
    const data = await getRules()
    expect(data.referenceDates).toEqual(['2026-12-10'])
    expect(data.parameters.map((parameter) => [parameter.label, parameter.value, parameter.unit])).toEqual([
      ['Short or long course boundary', 20, 'hours'],
      ['Warning window, short courses', 15, 'days'],
      ['Warning window, long courses', 30, 'days'],
      ['Certification window', 60, 'days'],
    ])
    expect(data.previews[0].employeeRate).toBeCloseTo(4.18, 1)
    expect(data.scenario).toMatchObject({ id: null, editable: false })
    expect(data.scenarios).toEqual([{ id: 'copy-1', name: 'Test copy 1' }])
    expect(data.notification.value).toBe('When a status changes')
  })

  it('shows the selected test copy with the daily notification frequency', async () => {
    window.localStorage.setItem('lighthouse.training.scenarioId', 'copy-2')
    const changed = { ...second, parameters: { ...second.parameters, referenceDate: '2026-12-20' }, parametersChangedBy: 'ana', parametersChangedAt: '2026-12-11T10:00:00Z' }
    stubFetch({
      [SCENARIOS]: { body: [baseline, first, changed] },
      [`GET ${SETTINGS}`]: { body: { ...settings, transitionFrequency: 'DAILY', changedBy: 'rui', changedAt: '2026-12-11T11:00:00Z' } },
    })
    const { getRules } = await load(() => import('./rules'))
    const data = await getRules()
    expect(data.referenceDates).toEqual(['2026-12-20'])
    expect(data.scenario).toEqual({ id: 'copy-2', name: 'Test copy 2', editable: true, changedBy: 'ana', changedAt: '2026-12-11T10:00:00Z' })
    expect(data.notification).toMatchObject({ value: 'Once a day', changedBy: 'rui', changedAt: '2026-12-11T11:00:00Z' })
    expect(data.defaults).toEqual({ referenceDate: '2026-12-10', values: [20, 15, 30, 60], notification: 'When a status changes' })
  })

  it('saves the second test copy with its date and windows, then recalculates it', async () => {
    const spy = stubFetch({
      [SCENARIOS]: { body: [baseline, first, second] },
      'PUT /api/compliance/scenarios/copy-2/parameters': { body: second },
      'POST /api/compliance/scenarios/copy-2/recalculate': { body: {} },
    })
    const { saveRules } = await load(() => import('./rules'))
    await saveRules({ scenarioId: 'copy-2', referenceDate: '2026-12-20', values: { pp0: 25, pp1: 10, pp2: 40, pp3: 45 } })
    expect(calls(spy)).toEqual([SCENARIOS, 'PUT /api/compliance/scenarios/copy-2/parameters', 'POST /api/compliance/scenarios/copy-2/recalculate'])
    expect(bodyOf(spy, 1)).toMatchObject({
      referenceDate: '2026-12-20',
      shortCourseMaxHours: 25,
      trainingWarningDaysShort: 10,
      trainingWarningDaysLong: 40,
      certificationWarningDays: 45,
      currency: 'EUR',
    })
  })

  it('saves the notification frequency with the learning endpoint only', async () => {
    const spy = stubFetch({ [`PUT ${SETTINGS}`]: { body: settings } })
    const { saveNotification } = await load(() => import('./rules'))
    await saveNotification('Once a day')
    expect(calls(spy)).toEqual([`PUT ${SETTINGS}`])
    expect(bodyOf(spy, 0)).toEqual({ transitionFrequency: 'DAILY' })
  })

  it('restores only the notification frequency when no test copy is selected', async () => {
    const spy = stubFetch({ [`POST ${SETTINGS}/reset`]: { body: settings } })
    const { restoreRules } = await load(() => import('./rules'))
    await restoreRules(null)
    expect(calls(spy)).toEqual([`POST ${SETTINGS}/reset`])
  })

  it('restores the notification frequency on its own', async () => {
    const spy = stubFetch({ [`POST ${SETTINGS}/reset`]: { body: settings } })
    const { restoreNotification } = await load(() => import('./rules'))
    await restoreNotification()
    expect(calls(spy)).toEqual([`POST ${SETTINGS}/reset`])
  })

  it('restores the selected test copy and the notification settings', async () => {
    const spy = stubFetch({
      'POST /api/compliance/scenarios/copy-2/reset': { body: second },
      'POST /api/compliance/scenarios/copy-2/recalculate': { body: {} },
      [`POST ${SETTINGS}/reset`]: { body: settings },
    })
    const { restoreRules } = await load(() => import('./rules'))
    await restoreRules('copy-2')
    expect(calls(spy)).toEqual(['POST /api/compliance/scenarios/copy-2/reset', 'POST /api/compliance/scenarios/copy-2/recalculate', `POST ${SETTINGS}/reset`])
  })

  it('creates the next numbered test copy and selects it', async () => {
    const spy = stubFetch({ [SCENARIOS]: { body: [baseline, first, second] }, 'POST /api/compliance/scenarios': { status: 201, body: { ...baseline, id: 'copy-3', kind: 'SIMULATION' } } })
    const { addTestCopy } = await load(() => import('./rules'))
    await addTestCopy()
    expect(bodyOf(spy, 1)).toEqual({ name: 'Test copy 3' })
    expect(window.localStorage.getItem('lighthouse.training.scenarioId')).toBe('copy-3')
  })
})
