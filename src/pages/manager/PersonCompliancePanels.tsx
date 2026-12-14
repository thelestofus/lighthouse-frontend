import { CellLink } from '../../components/DataTable'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { NumButton } from '../../components/NumButton/NumButton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import type { PersonDetailRecord } from '../../services/types/manager'
import { translateExplanation, translateSource } from './obligationText'
import styles from './PersonDetail.module.css'

export type CompliancePanel = 'plan' | 'obl'

export type ComplianceFigures = Pick<PersonDetailRecord, 'headline' | 'recoveryPlan' | 'obligations'>

function ObligationPanel({ record, id, reference, coursePath }: { record: ComplianceFigures; id: string; reference: string; coursePath?: (courseId: string) => string }) {
  const { t, fmt } = useI18n()
  const item = record.obligations.find((candidate) => candidate.id === id) ?? record.obligations[0]
  if (!item) return null
  return (
    <div className={styles.obligation}>
      <div className={styles.obligationTitle}>{item.title}</div>
      <div>
        <StateBadge state={item.state} />
      </div>
      <Lines
        items={[
          { label: t('Kind'), value: t(item.kind) },
          { label: t('Provider'), value: item.provider },
          { label: t('Duration'), value: item.durationHours === null ? t('missing') : fmt.duration(item.durationHours) },
          { label: t('Due'), value: fmt.date(item.dueDate) },
          { label: t('Deadline from'), value: t(item.deadlineOrigin) },
        ]}
      />
      <div>
        <div className={styles.label}>{t('How it is calculated')}</div>
        <div>{translateExplanation(item.explanation, t)}</div>
      </div>
      <div>
        <div className={styles.label}>{t('Source')}</div>
        <div>{translateSource(item.source, t)}</div>
      </div>
      {coursePath && (
        <div>
          <CellLink to={coursePath(item.courseId)}>{t('Open the course')}</CellLink>
        </div>
      )}
      <p className={styles.small}>{t('Reference date {0}', reference)}</p>
    </div>
  )
}

interface CompliancePanelsProps {
  record: ComplianceFigures
  referenceDate: string
  panel: CompliancePanel | null
  pick: string
  close: () => void
  coursePath?: (courseId: string) => string
}

export function CompliancePanels({ record, referenceDate, panel, pick, close, coursePath }: CompliancePanelsProps) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(referenceDate)
  const ranked = record.recoveryPlan.filter((step) => step.rank !== null)
  const missing = record.recoveryPlan.find((step) => step.durationHours === null)
  const how = missing
    ? t('Sum of the catalogue duration of the three shortest overdue trainings. {0} has no duration and is not counted.', missing.title)
    : t('Sum of the catalogue duration of the three courses.')
  return (
    <Drawer open={panel !== null} onClose={close} title={panel === 'obl' ? t('Where this deadline comes from') : t('Where this comes from')}>
      {panel === 'plan' && (
        <EvidencePanel
          big={fmt.duration(record.headline.shortestThreeHours)}
          how={how}
          extra={<Lines items={ranked.map((step) => ({ label: step.title, value: <span className={styles.planDuration}>{fmt.duration(step.durationHours ?? 0)}</span> }))} />}
          source={[t('Training_Catalogue.csv, {0}, {1} and {2}', ...ranked.map((step) => step.courseId)), t('Reference date {0}', reference)]}
        />
      )}
      {panel === 'obl' && <ObligationPanel record={record} id={pick} reference={reference} coursePath={coursePath} />}
    </Drawer>
  )
}

export function PersonHeadline({ record, onOpenPlan }: { record: ComplianceFigures; onOpenPlan: () => void }) {
  const { t, fmt } = useI18n()
  const { overdue, dueSoon, shortestThree, shortestThreeHours } = record.headline
  if (shortestThree >= 3) {
    const text =
      dueSoon.count > 0
        ? t('{0} trainings overdue and {1} due in {2} days. The three shortest take', overdue, dueSoon.count, dueSoon.inDays)
        : t('{0} trainings overdue. The three shortest take', overdue)
    return (
      <>
        {`${text} `}
        <NumButton onClick={onOpenPlan}>{fmt.duration(shortestThreeHours)}</NumButton>
        {'.'}
      </>
    )
  }
  const overdueText = overdue === 0 ? `${t('Nothing overdue')}.` : overdue === 1 ? t('1 training overdue.') : t('{0} trainings overdue.', overdue)
  return dueSoon.count > 0 ? `${overdueText} ${t('{0} due in {1} days.', dueSoon.count, dueSoon.inDays)}` : overdueText
}
