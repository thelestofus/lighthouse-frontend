import { apiFetch, apiJson, UPLOAD_TIMEOUT_MS } from './api'
import type { ApiCourse } from './types/learning-api'

export const COVER_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const COVER_MAX_BYTES = 5 * 1024 * 1024
const GENERATION_TIMEOUT_MS = 150_000
const CATALOGUE = '/api/learning/catalog'
const EXTENSIONS: Readonly<Record<string, string>> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }

export interface CoverFacts {
  title: string
  provider: string
  description: string
  category: string | null
  durationHours: number | null
}

function coverPath(courseId: string): string {
  return `${CATALOGUE}/${encodeURIComponent(courseId)}/cover`
}

export function isCoverFile(file: File): boolean {
  return COVER_TYPES.includes(file.type) && file.size <= COVER_MAX_BYTES
}

export async function downloadCover(courseId: string, token: string, signal: AbortSignal): Promise<Blob> {
  const response = await apiFetch(`${coverPath(courseId)}?v=${encodeURIComponent(token)}`, { signal })
  return response.blob()
}

export async function generateCover(facts: CoverFacts, courseId: string, signal?: AbortSignal): Promise<File> {
  const response = await apiFetch(`${CATALOGUE}/cover-drafts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(facts),
    timeoutMs: GENERATION_TIMEOUT_MS,
    signal,
  })
  const blob = await response.blob()
  const type = COVER_TYPES.includes(blob.type) ? blob.type : 'image/webp'
  return new File([blob], `${courseId}-cover.${EXTENSIONS[type]}`, { type })
}

export function uploadCover(courseId: string, file: File): Promise<ApiCourse> {
  const form = new FormData()
  form.append('file', file, file.name)
  return apiJson<ApiCourse>(coverPath(courseId), { method: 'PUT', body: form, timeoutMs: UPLOAD_TIMEOUT_MS })
}

export function removeCover(courseId: string): Promise<ApiCourse> {
  return apiJson<ApiCourse>(coverPath(courseId), { method: 'DELETE' })
}
