import { afterEach, describe, expect, it, vi } from 'vitest'

const course = { id: 'C00001', title: 'Alpha', description: null, provider: 'IFCAM', providerContentId: 'P1', category: 'Strategic', durationHours: 2, costEur: 0, active: true, url: 'https://x.invalid/1', version: 0 }
const records = { obligations: null, piforCodes: [], importedVoluntary: 0, activity: [] }

function stubFetch() {
  const spy = vi.fn(async (path: string) => {
    if (path.endsWith('/usage')) return Response.json({ requests: 0, voluntary: 0, mandatory: 0, recommended: 0, paths: [] })
    if (path.includes('/records?')) return Response.json(records)
    if (path.startsWith('/api/learning/catalog?')) return Response.json({ items: [course], totalPages: 1 })
    return Response.json(course)
  })
  vi.stubGlobal('fetch', spy)
  return spy
}

async function recordsPath(): Promise<string> {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  const spy = stubFetch()
  const { getCourseAdminDetail } = await import('./course-admin-detail')
  await getCourseAdminDetail('C00001')
  return spy.mock.calls.map(([path]) => String(path)).find((path) => path.includes('/records?')) ?? ''
}

afterEach(() => {
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('course records scenario', () => {
  it('asks for the baseline when no test copy is selected', async () => {
    expect(await recordsPath()).toBe('/api/compliance/courses/C00001/records?provider=IFCAM&contentId=P1')
  })

  it('asks for the selected test copy', async () => {
    window.localStorage.setItem('lighthouse.training.scenarioId', 'copy-2')
    expect(await recordsPath()).toBe('/api/compliance/courses/C00001/records?provider=IFCAM&contentId=P1&scenarioId=copy-2')
  })
})
