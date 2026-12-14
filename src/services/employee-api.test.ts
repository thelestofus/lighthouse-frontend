import fs from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

function sample(name: string): unknown {
  return JSON.parse(fs.readFileSync(`mock/samples/employee/${name}.json`, 'utf8'))
}

function answer(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

const learningPath = {
  id: 'LP001',
  personId: 'p1',
  pathId: 'LP001',
  title: 'Integrated Professional Development',
  assignedOn: '2026-11-20',
  dueOn: '2026-12-20',
  mandatoryModules: 2,
  completedModules: 1,
  percent: 50,
  status: 'IN_PROGRESS',
  validationError: null,
  modules: [
    { number: 1, moduleId: 'LM01', courseId: 'C00043', title: 'First module', provider: 'LinkedIn', mandatory: true, completed: true, completedOn: '2026-11-25', completionEvidence: { activityId: 'ACT-1', completedOn: '2026-11-25', evidenceCount: 2 } },
    { number: 2, moduleId: 'LM02', courseId: 'C00044', title: 'Second module', provider: 'IFCAM', mandatory: true, completed: false, completedOn: null, completionEvidence: null },
  ],
}

const emptyPath = { ...learningPath, id: 'LP002', pathId: 'LP002', title: 'Empty path', mandatoryModules: 0, completedModules: 0, percent: null, status: 'NOT_APPLICABLE', validationError: 'path-has-no-mandatory-modules', modules: [] }

const platformActivity = [{ provider: 'IFCAM', records: 17, lastActivityOn: '2026-11-30', hours: 4.5 }, { provider: 'Pluralsight', records: 2, lastActivityOn: null, hours: null }]

const platformAccess = {
  personId: 'p1',
  platforms: [
    { platform: 'IFCAM', state: 'ACTIVE', renewalDate: '2027-01-31' },
    { platform: 'LinkedIn', state: 'UNKNOWN', renewalDate: null },
  ],
}

const assignments = [
  { id: 'ASG1', personId: 'p1', person: 'Adriana Esteves', courseId: 'C00017', course: 'Determine the risks and limitations of AI', provider: 'IFCAM', durationHours: 0.25, type: 'RECOMMENDED', assignedByPersonId: 'm1', assignedBy: 'Adriana Ramos', assignedDate: '2026-12-01', targetDate: null, state: 'ASSIGNED', version: 0 },
  { id: 'ASG2', personId: 'p1', person: 'Adriana Esteves', courseId: 'C00072', course: 'Schedules', provider: 'LinkedIn', durationHours: null, type: 'RECOMMENDED', assignedByPersonId: 'm1', assignedBy: 'Adriana Ramos', assignedDate: '2026-12-02', targetDate: null, state: 'ACCEPTED', version: 1 },
  { id: 'ASG4', personId: 'p1', person: 'Adriana Esteves', courseId: 'C00099', course: 'Free extra', provider: 'IFCAM', durationHours: 2, type: 'VOLUNTARY', assignedByPersonId: 'p1', assignedBy: 'Adriana Esteves', assignedDate: '2026-12-03', targetDate: null, state: 'ACCEPTED', version: 0 },
  { id: 'ASG3', personId: 'p1', person: 'Adriana Esteves', courseId: 'C00010', course: 'Mandatory one', provider: 'IFCAM', durationHours: 1, type: 'MANDATORY', assignedByPersonId: 'm1', assignedBy: 'Adriana Ramos', assignedDate: '2026-12-02', targetDate: '2026-12-30', state: 'ASSIGNED', version: 0 },
]

async function inApiMode() {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  const fetchSpy = vi.fn(async (path: string) => {
    if (path === '/api/compliance/me/home') return answer(sample('home'))
    if (path === '/api/compliance/me/obligations') return answer(sample('obligations'))
    if (path === '/api/learning/paths/mine') return answer([learningPath, emptyPath])
    if (path === '/api/compliance/me/platform-activity') return answer(platformActivity)
    if (path === '/api/learning/platform-access/mine') return answer(platformAccess)
    if (path.startsWith('/api/learning/assignments/mine')) return answer({ items: assignments, page: 0, size: 100, totalItems: assignments.length, totalPages: 1 })
    return new Response('{}', { status: 404 })
  })
  vi.stubGlobal('fetch', fetchSpy)
  return { fetchSpy, home: await import('./home'), training: await import('./my-training') }
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('employee services in api mode', () => {
  it('reads the home from Compliance and defaults the missing progress', async () => {
    const { fetchSpy, home } = await inApiMode()
    const data = await home.getEmployeeHome()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(data.overdueCount).toBe(4)
    expect(data.start.map((course) => course.courseId)).toEqual(['C00012', 'C00010', 'C00013'])
    expect(data.next.every((course) => course.progress === 0)).toBe(true)
    expect(data.deadline).toMatchObject({ entryDate: '2024-10-01', initialDays: 30 })
  })

  it('takes the obligations from Compliance and the learning parts from Learning', async () => {
    const { training } = await inApiMode()
    const view = await training.getMyTraining()
    expect(view.todo.map((row) => row.id)).toEqual(['C00010', 'C00012', 'C00013', 'C00055', 'C00175', 'C00295'])
    expect(view.todo[3]).toMatchObject({ provider: 'LinkedIn Learning', origin: 'Assignment target date', durationHours: null })
    expect(view.completed.map((row) => row.id)).toEqual(['C00006', 'C00005', 'C00004'])
    expect(view.summary).toMatchObject({ completed: 3, total: 9, overdue: 4 })
    expect(view.tabs.map((tab) => [tab.key, tab.count])).toEqual([
      ['todo', 6],
      ['rec', 2],
      ['vol', 1],
      ['path', 2],
      ['done', 3],
      ['acc', 0],
    ])
    const evidence = view.evidence.find((item) => item.id === view.todo[3].evidenceId)
    expect(evidence).toMatchObject({ headline: { type: 'date', value: '2026-12-01' }, referenceDate: '2026-12-10' })
    expect(evidence?.how).toMatchObject({ type: 'template', values: [{ type: 'date', value: '2026-12-02' }] })
  })

  it('maps the path, the platform access and the recommendations of Learning without inventing values', async () => {
    const { training } = await inApiMode()
    const view = await training.getMyTraining()
    expect(view.paths.map((path) => [path.id, path.percent, path.state])).toEqual([
      ['LP001', 50, 'In Progress'],
      ['LP002', null, 'Not Applicable'],
    ])
    expect(view.paths[0].modules.map((module) => [module.code, module.state, module.provider, module.completion])).toEqual([
      ['LM01', 'Completed', 'LinkedIn Learning', { activityId: 'ACT-1', count: 2 }],
      ['LM02', 'Not Started', 'IFCAM', null],
    ])
    for (const path of view.paths) expect(view.evidence.some((item) => item.id === path.evidenceId)).toBe(true)
    expect(view.voluntary).toEqual([{ id: 'ASG4', courseId: 'C00099', title: 'Free extra', provider: 'IFCAM', durationHours: 2, enrolledOn: '2026-12-03' }])
    expect(view.access.map((row) => [row.platform, row.licenceState, row.renewal, row.seenInExports, row.activity])).toEqual([
      ['IFCAM', 'Active', '2027-01-31', true, { records: 17, lastActivityOn: '2026-11-30', hours: 4.5 }],
      ['LinkedIn Learning', 'Unknown', null, false, null],
      ['Pluralsight', 'Unknown', null, true, { records: 2, lastActivityOn: null, hours: null }],
    ])
    expect(view.access[1].mandatory).toEqual({ total: 3, completed: 0, open: 3 })
    expect(view.openOnPlatformWithoutLicence).toEqual({ platform: 'LinkedIn Learning', count: 3 })
    expect(view.recommendations.map((row) => [row.id, row.courseId, row.recommendedBy, row.provider])).toEqual([
      ['ASG1', 'C00017', 'Adriana Ramos', 'IFCAM'],
      ['ASG2', 'C00072', 'Adriana Ramos', 'LinkedIn Learning'],
    ])
    expect(view.initial.acceptedRecommendations).toEqual(['ASG2'])
  })

  it('only uses texts that exist in every language', async () => {
    const { training } = await inApiMode()
    const view = await training.getMyTraining()
    const dictionaries: Record<string, string>[] = ['pt', 'es', 'fr'].map((lang) => JSON.parse(fs.readFileSync(`src/i18n/locales/${lang}.json`, 'utf8')))
    const keys = view.evidence.flatMap((item) => [item.how, ...item.sources].map((value) => (typeof value === 'string' ? value : 'template' in value ? value.template : value.type === 'label' ? value.value : '')))
    for (const key of keys) for (const dictionary of dictionaries) expect(dictionary[key], key).toBeDefined()
  })
})
