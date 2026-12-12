import { afterEach, describe, expect, it, vi } from 'vitest'

const KEY = 'lighthouse.training.scenarioId'

async function loadModules() {
  vi.resetModules()
  vi.doMock('./auth/config', () => ({ authConfig: { mode: 'demo' } }))
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  const selection = await import('./scenario-selection')
  const scenarios = await import('./scenarios-api')
  return { ...selection, ...scenarios }
}

function stubScenarios(ids: string[]) {
  const body = ids.map((id) => ({ id, name: id, kind: 'SIMULATION', parameters: {}, currentRun: null, parametersChangedBy: null, parametersChangedAt: null }))
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })))
}

afterEach(() => {
  window.localStorage.clear()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.doUnmock('./auth/config')
})

describe('scenario selection', () => {
  it('is the baseline until a test copy is chosen', async () => {
    const { selectedScenarioId } = await loadModules()
    expect(selectedScenarioId()).toBeNull()
  })

  it('survives a reload by reading the stored id again', async () => {
    const first = await loadModules()
    first.selectScenario('copy-2')
    const afterReload = await loadModules()
    expect(afterReload.selectedScenarioId()).toBe('copy-2')
    expect(window.localStorage.getItem(KEY)).toBe('copy-2')
  })

  it('tells subscribers about every change and stops after they unsubscribe', async () => {
    const { selectScenario, subscribeToScenarioSelection } = await loadModules()
    const listener = vi.fn()
    const unsubscribe = subscribeToScenarioSelection(listener)
    selectScenario('copy-1')
    selectScenario(null)
    unsubscribe()
    selectScenario('copy-2')
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('adds the scenario id to the query only when a copy is selected', async () => {
    const { selectScenario, withScenario } = await loadModules()
    expect(withScenario(new URLSearchParams({ a: '1' })).toString()).toBe('a=1')
    selectScenario('copy-1')
    expect(withScenario(new URLSearchParams({ a: '1' })).toString()).toBe('a=1&scenarioId=copy-1')
  })

  it('keeps the stored id while the scenario still exists', async () => {
    window.localStorage.setItem(KEY, 'copy-1')
    stubScenarios(['copy-1'])
    const { fetchScenarios, selectedScenarioId } = await loadModules()
    await fetchScenarios()
    expect(selectedScenarioId()).toBe('copy-1')
  })

  it('clears the stored id when the scenario no longer exists', async () => {
    window.localStorage.setItem(KEY, 'gone')
    stubScenarios(['copy-1'])
    const { fetchScenarios, selectedScenarioId } = await loadModules()
    await fetchScenarios()
    expect(selectedScenarioId()).toBeNull()
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })

  it('keeps the selection per signed-in user', async () => {
    const { selectScenario, selectedScenarioId, setSelectionOwner } = await loadModules()
    setSelectionOwner('Ana')
    selectScenario('copy-1')
    setSelectionOwner('Rui')
    expect(selectedScenarioId()).toBeNull()
    setSelectionOwner('Ana')
    expect(selectedScenarioId()).toBe('copy-1')
    expect(window.localStorage.getItem(`${KEY}.Ana`)).toBe('copy-1')
    expect(window.localStorage.getItem(KEY)).toBeNull()
  })
})

