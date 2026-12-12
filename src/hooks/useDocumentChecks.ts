import { useI18n } from '../i18n/useI18n'
import { getDocumentChecks } from '../services/certification-review'
import { dataSource } from '../services/client'
import type { CertificationReview, DocumentCheck } from '../services/types/training-admin'
import { useResource } from './useResource'

export interface DocumentChecks {
  loading: boolean
  checks: DocumentCheck[] | null
}

export function useDocumentChecks(review: CertificationReview): DocumentChecks {
  const { lang } = useI18n()
  const reads = dataSource() === 'api' && review.checks === null
  const resource = useResource(() => getDocumentChecks(review, lang), `document-checks:${review.certificate.id}:${reads ? lang : 'static'}`)
  if (!reads) return { loading: false, checks: review.checks }
  return { loading: resource.phase === 'waiting' || resource.phase === 'skeleton', checks: resource.data ?? null }
}
