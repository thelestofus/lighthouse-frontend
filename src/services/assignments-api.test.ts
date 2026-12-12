import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

function answer(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

const course = { id: 'C1', title: 'Course one', provider: 'LinkedIn', durationHours: 0.5 }
let fetchSpy: ReturnType<typeof vi.fn>

async function inApiMode() {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  fetchSpy = vi.fn(async (path: string) => {
    if (path.startsWith('/api/learning/catalog')) return answer({ items: [course], page: 0, size: 100, totalItems: 1, totalPages: 1 })
    if (path === '/api/learning/assignments/bulk') return answer({ created: [{ id: 'A1' }, { id: 'A2' }], skippedPersonIds: ['p3'] })
    if (path === '/api/learning/assignments/accept') return answer([{ id: 'A1' }])
    return answer({}, 404)
  })
  vi.stubGlobal('fetch', fetchSpy)
}

beforeEach(inApiMode)

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('manager and employee learning actions in api mode', () => {
  it('offers the active catalogue to the recommend and assign modals', async () => {
    const { getManagerActions } = await import('./manager-actions')
    const actions = await getManagerActions()
    expect(actions.recommendable).toEqual([{ id: 'C1', title: 'Course one', provider: 'LinkedIn Learning', durationHours: 0.5 }])
    expect(actions.assignable).toEqual(actions.recommendable)
    expect(fetchSpy.mock.calls[0][0]).toBe('/api/learning/catalog?active=true&page=0&size=100')
  })

  it('posts a bulk assignment and counts created and skipped people', async () => {
    const { assignCourse } = await import('./manager-assignments')
    const outcome = await assignCourse({ personIds: ['p1', 'p2', 'p3'], courseId: 'C1', type: 'MANDATORY', targetDate: '2027-01-31' })
    expect(outcome).toEqual({ created: 2, skipped: 1 })
    const [, request] = fetchSpy.mock.calls[0]
    expect(request.method).toBe('POST')
    expect(JSON.parse(request.body)).toEqual({ personIds: ['p1', 'p2', 'p3'], courseId: 'C1', type: 'MANDATORY', targetDate: '2027-01-31' })
  })

  it('accepts recommendations with the list endpoint', async () => {
    const { acceptRecommendations } = await import('./recommendations')
    await acceptRecommendations(['A1', 'A2'])
    const [path, request] = fetchSpy.mock.calls[0]
    expect(path).toBe('/api/learning/assignments/accept')
    expect(JSON.parse(request.body)).toEqual({ assignmentIds: ['A1', 'A2'] })
  })
})
