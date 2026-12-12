import type { Lang } from '../i18n/languages'
import { apiJson } from './api'
import type { CertificateReading, InsightFacts, InsightKind, InsightResults } from './types/insights'

const INSIGHTS_PATH = '/api/learning/insights'
export const INSIGHT_TIMEOUT_MS = 45_000

export function requestInsight<K extends InsightKind>(kind: K, facts: InsightFacts[K], language: Lang, signal?: AbortSignal): Promise<InsightResults[K]> {
  return apiJson<InsightResults[K]>(`${INSIGHTS_PATH}/${kind}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, facts }),
    timeoutMs: INSIGHT_TIMEOUT_MS,
    signal,
  })
}

export function readCertificate(file: File, language: Lang): Promise<CertificateReading> {
  const form = new FormData()
  form.append('file', file, file.name)
  form.append('language', language)
  return apiJson<CertificateReading>(`${INSIGHTS_PATH}/certificate-reading`, { method: 'POST', body: form, timeoutMs: INSIGHT_TIMEOUT_MS })
}

export function readCertificationDocument(certificationId: string, language: Lang): Promise<CertificateReading> {
  const query = new URLSearchParams({ language })
  return apiJson<CertificateReading>(`/api/learning/certifications/${encodeURIComponent(certificationId)}/document-reading?${query}`, { timeoutMs: INSIGHT_TIMEOUT_MS })
}

const PSEUDONYM = /\bp(\d{1,3})\b/g

export function restoreNames(text: string, names: Readonly<Record<string, string>>): string {
  return text.replace(PSEUDONYM, (match) => names[match] ?? match)
}
