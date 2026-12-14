import type { ReactNode } from 'react'
import type { Resource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { REQUESTER } from '../../lib/briefFacts'
import type { BriefRecords, BriefSubject } from '../../services/approval-brief'
import { restoreNames } from '../../services/insights'
import type { ApprovalBrief } from '../../services/types/insights'
import { CellLink } from '../DataTable'
import { Lines } from '../Layout/Blocks'
import { Skeleton, SkeletonBar } from '../Skeleton/Skeleton'
import styles from './LiveBrief.module.css'

export interface LiveBriefProps {
  subject: BriefSubject
  records: BriefRecords
  insight: Resource<ApprovalBrief | null>
  note: string
  personPath?: string
}

export function briefPending(insight: Resource<ApprovalBrief | null>): boolean {
  return insight.phase === 'waiting' || insight.phase === 'skeleton'
}

export function LiveBrief({ subject, records, insight, note, personPath }: LiveBriefProps) {
  const { t, tr, fmt } = useI18n()
  const names = { [REQUESTER]: subject.person }
  const brief = insight.phase === 'ready' ? insight.data : null
  const failed = insight.phase === 'error'
  const { obligation } = records
  const missing = <span className={styles.muted}>{t('missing')}</span>
  const byId = new Map(records.candidates.map((course) => [course.id, course]))
  const alternatives = (brief?.alternatives ?? []).flatMap((pick) => {
    const course = byId.get(pick.courseId)
    return course ? [{ course, why: restoreNames(pick.why, names) }] : []
  })
  const lines: { label: ReactNode; value: ReactNode }[] = [
    { label: t('Requested cost'), value: fmt.money(subject.costEur, 'EUR') },
    { label: t('Catalogue price'), value: records.cataloguePriceEur === null ? missing : fmt.money(records.cataloguePriceEur, 'EUR') },
    { label: t('Already assigned'), value: obligation ? t('{0}, due {1}', t(obligation.kind), fmt.date(obligation.dueDate)) : t('Not assigned') },
    { label: t('Completed this course'), value: obligation?.completedOn ? fmt.date(obligation.completedOn) : t('Not completed') },
    { label: personPath ? tr('Other requests from {0}', <CellLink to={personPath}>{subject.person}</CellLink>) : t('Other requests from {0}', subject.person), value: records.otherRequests.length === 0 ? t('None') : records.otherRequests.join(', ') },
  ]
  return (
    <div className={styles.brief}>
      {briefPending(insight) && (
        <Skeleton>
          <SkeletonBar width={90} />
          <SkeletonBar width={60} />
        </Skeleton>
      )}
      {brief && <p className={styles.lead}>{restoreNames(brief.lead, names)}</p>}
      <Lines items={lines} />
      {alternatives.length > 0 && (
        <div>
          <div className={styles.label}>{t('Free alternatives in the catalogue')}</div>
          <ul className={styles.alternatives}>
            {alternatives.map(({ course, why }) => (
              <li key={course.id}>
                <div>{t('{0} · {1} · {2} · free', course.title, course.id, course.provider ?? t('missing'))}</div>
                <div className={styles.why}>{why}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {brief && <p className={styles.note}>{note}</p>}
      {failed && <p className={styles.note}>{t('AI is unavailable, so only the records are shown.')}</p>}
    </div>
  )
}
