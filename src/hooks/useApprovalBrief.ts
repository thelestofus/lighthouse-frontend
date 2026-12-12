import { useMemo } from 'react'
import { useI18n } from '../i18n/useI18n'
import { briefFacts } from '../lib/briefFacts'
import { getBriefRecords } from '../services/approval-brief'
import type { BriefSubject, BriefViewer } from '../services/approval-brief'
import { useInsight } from './useInsight'
import { useResource } from './useResource'

export function useApprovalBrief(subject: BriefSubject | null, viewer: BriefViewer) {
  const { fmt } = useI18n()
  const requestId = subject?.requestId ?? ''
  const records = useResource(() => (subject === null ? Promise.resolve(null) : getBriefRecords(subject, viewer)), subject === null ? 'approval-brief:idle' : `approval-brief:${viewer}:${requestId}`)
  const data = records.data ?? null
  const facts = useMemo(() => (subject !== null && data !== null ? briefFacts(subject, data, fmt) : null), [subject, data, fmt])
  const insight = useInsight('approval-brief', facts, requestId)
  return { records, insight }
}
