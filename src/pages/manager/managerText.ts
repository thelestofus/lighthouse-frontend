import type { Formatter } from '../../lib/format'
import type { TeamRow } from '../../services/types/manager'

type Translate = (key: string, ...values: (string | number)[]) => string

export function timeToFinish(row: TeamRow, t: Translate, fmt: Formatter): string {
  if (row.state !== 'Non-Compliant') return t('Nothing overdue')
  const time = fmt.duration(row.overdueHours)
  return row.missingDurations > 0 ? t('{0} + 1 missing', time) : time
}

export function sourceText(provider: string, durationHours: number | null, t: Translate, fmt: Formatter): string {
  return durationHours === null ? t('{0} · duration missing', provider) : `${provider} · ${fmt.duration(durationHours)}`
}

const DECISION_TEXT = {
  Manager: { approved: 'Approved by the Manager', rejected: 'Rejected by the Manager' },
  Training: { approved: 'Approved by Training', rejected: 'Rejected by Training' },
  Finance: { approved: 'Approved by Finance', rejected: 'Rejected by Finance' },
} as const

export function decisionText(by: keyof typeof DECISION_TEXT, outcome: 'approved' | 'rejected', t: Translate): string {
  return t(DECISION_TEXT[by][outcome])
}
