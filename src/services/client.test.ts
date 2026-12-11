import { beforeEach, describe, expect, it, vi } from 'vitest'

async function latencyFor(search: string, mode: 'demo' | 'keycloak' = 'demo'): Promise<number> {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode } }))
  window.history.replaceState(null, '', `/${search}`)
  const { configuredLatency } = await import('./client')
  return configuredLatency()
}

beforeEach(() => {
  window.sessionStorage.clear()
  vi.unstubAllEnvs()
})

describe('fixture latency override', () => {
  it('accepts the query parameter in demo mode', async () => {
    expect(await latencyFor('?latency=250')).toBe(250)
  })

  it('caps the value at 10000 ms', async () => {
    expect(await latencyFor('?latency=99999999')).toBe(10_000)
  })

  it('ignores negative and non-numeric values', async () => {
    expect(await latencyFor('?latency=-5')).toBe(0)
    expect(await latencyFor('?latency=abc')).toBe(0)
  })

  it('ignores the query parameter and stored value outside demo mode and dev', async () => {
    vi.stubEnv('DEV', false)
    window.sessionStorage.setItem('lighthouse.latency', '5000')
    expect(await latencyFor('?latency=250', 'keycloak')).toBe(0)
  })
})
