import { ApiError, apiFetch, apiJson } from './api'
import type { AcceptanceRunWire, AiQualityRunWire } from './types/compliance-api'

const ACCEPTANCE = '/api/compliance/acceptance/runs/latest'
const AI_QUALITY = '/api/compliance/ai-quality/runs/latest'

async function latestOrNull<T>(path: string): Promise<T | null> {
  try {
    return await apiJson<T>(path)
  } catch (error) {
    if (error instanceof ApiError && error.kind === 'notFound') return null
    throw error
  }
}

export function fetchLatestAcceptanceRun(): Promise<AcceptanceRunWire | null> {
  return latestOrNull<AcceptanceRunWire>(ACCEPTANCE)
}

export function fetchLatestAiQualityRun(): Promise<AiQualityRunWire | null> {
  return latestOrNull<AiQualityRunWire>(AI_QUALITY)
}

export async function fetchAcceptanceReport(): Promise<{ blob: Blob; contentDisposition: string | null }> {
  const response = await apiFetch(`${ACCEPTANCE}/report.csv`)
  return { blob: await response.blob(), contentDisposition: response.headers.get('Content-Disposition') }
}
