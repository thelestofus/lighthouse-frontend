import { afterEach, describe, expect, it, vi } from 'vitest'

async function loadClient(source: string | undefined) {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  if (source !== undefined) vi.stubEnv('VITE_DATA_SOURCE', source)
  return import('./client')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('data source', () => {
  it('reads the snapshot fixtures by default', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const { dataSource, loadData } = await loadClient(undefined)
    expect(dataSource()).toBe('fixtures')
    const team = await loadData<{ rows: unknown[] }>('manager/team')
    expect(team.rows).toHaveLength(56)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('calls the API path with a correlation id in api mode', async () => {
    const fetchSpy = vi.fn(async () => new Response(JSON.stringify({ rows: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    vi.stubGlobal('fetch', fetchSpy)
    const { dataSource, loadData, dataPath } = await loadClient('api')
    expect(dataSource()).toBe('api')
    expect(await loadData('manager/team')).toEqual({ rows: [] })
    expect(dataPath('manager/team')).toBe('/api/learning/manager/team')
    const [path, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit & { headers: Record<string, string> }]
    expect(path).toBe('/api/learning/manager/team')
    expect(init.headers['X-Correlation-Id']).toMatch(/^[0-9a-f-]{36}$/)
  })
})
