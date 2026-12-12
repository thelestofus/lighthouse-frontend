import { apiJson } from './api'
import { authConfig } from './auth/config'
import routes from './data-routes.json'

const LATENCY_KEY = 'lighthouse.latency'
const MAX_LATENCY_MS = 10_000

function overridesAllowed(): boolean {
  return authConfig.mode === 'demo' || import.meta.env.DEV
}

function requestedLatency(): string | null {
  if (!overridesAllowed()) return null
  const fromUrl = new URLSearchParams(window.location.search).get('latency')
  if (fromUrl !== null) window.sessionStorage.setItem(LATENCY_KEY, fromUrl)
  return fromUrl ?? window.sessionStorage.getItem(LATENCY_KEY)
}

export function configuredLatency(): number {
  const value = Number(requestedLatency() ?? import.meta.env.VITE_FIXTURE_LATENCY_MS ?? 0)
  return Number.isFinite(value) && value > 0 ? Math.min(value, MAX_LATENCY_MS) : 0
}

const latency = configuredLatency()

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => window.setTimeout(resolve, ms)) : Promise.resolve()
}

export type DataKey = keyof typeof routes
export type DataSource = 'fixtures' | 'api'

const fixtures = import.meta.glob<{ default: unknown }>('./fixtures/**/*.json')

export function dataSource(): DataSource {
  return import.meta.env.VITE_DATA_SOURCE === 'api' ? 'api' : 'fixtures'
}

export function dataPath(key: DataKey): string {
  return routes[key].path
}

export async function loadData<T>(key: DataKey): Promise<T> {
  if (dataSource() === 'api') return apiJson<T>(dataPath(key))
  const loader = fixtures[`./fixtures/${key}.json`]
  if (!loader) throw new Error(`No fixture for ${key}`)
  const [module] = await Promise.all([loader(), wait(latency)])
  return module.default as T
}

export async function fromFixture<T>(load: () => Promise<{ default: T }>): Promise<T> {
  const [module] = await Promise.all([load(), wait(latency)])
  return module.default
}

export async function afterLatency<T>(value: T): Promise<T> {
  await wait(latency)
  return value
}
