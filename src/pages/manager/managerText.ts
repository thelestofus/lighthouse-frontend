import type { Formatter } from '../../lib/format'
import type { CourseOption, TeamRow } from '../../services/types/manager'

type Translate = (key: string, ...values: (string | number)[]) => string

export function timeToFinish(row: TeamRow, t: Translate, fmt: Formatter): string {
  if (row.state !== 'Non-Compliant') return t('Nothing overdue')
  const time = fmt.duration(row.overdueHours)
  return row.missingDurations > 0 ? t('{0} + 1 missing', time) : time
}

export function courseOptionLabel(course: CourseOption, t: Translate, fmt: Formatter): string {
  const head = `${course.title} · ${course.provider}`
  return course.durationHours === null ? t('{0} · duration missing', head) : `${head} · ${fmt.duration(course.durationHours)}`
}

export function sourceText(provider: string, durationHours: number | null, t: Translate, fmt: Formatter): string {
  return durationHours === null ? t('{0} · duration missing', provider) : `${provider} · ${fmt.duration(durationHours)}`
}
