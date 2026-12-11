import { authConfig } from './auth/config'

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

export async function fromFixture<T>(load: () => Promise<{ default: T }>): Promise<T> {
  const [module] = await Promise.all([load(), wait(latency)])
  return module.default
}

export async function afterLatency<T>(value: T): Promise<T> {
  await wait(latency)
  return value
}
