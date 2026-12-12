import type { ReactNode } from 'react'
import { EvidencePanel } from '../../../components/Evidence/EvidencePanel'
import { Lines } from '../../../components/Layout/Blocks'
import { useI18n } from '../../../i18n/useI18n'
import type { Evidence } from '../../../services/types/employee-learning'
import { useRenderValue } from './useRenderValue'

export function EvidenceBody({ evidence }: { evidence: Evidence }) {
  const { t, fmt } = useI18n()
  const render = useRenderValue()
  const source: ReactNode[] = evidence.sources.map((line) => (typeof line === 'string' ? t(line) : render(line)))
  if (evidence.referenceDate) source.push(t('Reference date {0}', fmt.date(evidence.referenceDate)))
  const records = evidence.records.map((record) => ({ label: render(record.label), value: render(record.value) }))
  return <EvidencePanel big={render(evidence.headline)} how={render(evidence.how)} extra={records.length > 0 ? <Lines items={records} /> : undefined} source={source} />
}
