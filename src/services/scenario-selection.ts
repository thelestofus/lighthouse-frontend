import { ApiError } from './api'

const STORAGE_KEY = 'lighthouse.training.scenarioId'
const NOT_FOUND = 404

const listeners = new Set<() => void>()
let owner: string | null = null

function storageKey(): string {
  return owner === null ? STORAGE_KEY : `${STORAGE_KEY}.${owner}`
}

export function setSelectionOwner(next: string | null): void {
  owner = next
}

export function selectedScenarioId(): string | null {
  return window.localStorage.getItem(storageKey())
}

export function announceSelection(): void {
  listeners.forEach((listener) => listener())
}

export function selectScenario(id: string | null): void {
  if (id === selectedScenarioId()) return
  if (id === null) window.localStorage.removeItem(storageKey())
  else window.localStorage.setItem(storageKey(), id)
  announceSelection()
}

export function subscribeToScenarioSelection(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function withScenario(params: URLSearchParams): URLSearchParams {
  const id = selectedScenarioId()
  if (id !== null) params.set('scenarioId', id)
  return params
}

export async function requestWithScenario<T>(request: () => Promise<T>): Promise<T> {
  const sentScenario = selectedScenarioId()
  try {
    return await request()
  } catch (error) {
    if (sentScenario === null || !(error instanceof ApiError) || error.status !== NOT_FOUND) throw error
    selectScenario(null)
    return request()
  }
}
