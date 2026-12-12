import type { ReactNode } from 'react'
import { rateText } from '../../lib/rate'
import { Button } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { History } from '../../components/Flow/History'
import type { HistoryItem } from '../../components/Flow/History'
import { Icon } from '../../components/Icon/Icon'
import { Lines, Muted, Row, Rows } from '../../components/Layout/Blocks'
import { Section } from '../../components/Layout/Section'
import { NumButton } from '../../components/NumButton/NumButton'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import type { StateKey } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { useI18n } from '../../i18n/useI18n'
import type { CourseAdminDetail, CourseHistoryEntry, CourseObligations, CourseObligationsView, CourseProviderActivity, CourseUsage } from '../../services/types/training-admin'
import type { CourseAdminState } from './useCourseAdminState'
import styles from './CourseDetail.module.css'

export type CoursePanel = 'dur' | 'obl'

function Item({ title, text, right }: { title: ReactNode; text: ReactNode; right?: ReactNode }) {
  return (
    <Row>
      <div className={styles.itemMain}>
        <div className={styles.itemTitle}>{title}</div>
        <div className={styles.itemText}>{text}</div>
      </div>
      {right}
    </Row>
  )
}

function NotRecorded() {
  const { t } = useI18n()
  return <EmptyState title={t('None recorded')} text={t('This information is not available in the data. Lighthouse holds training, certification and access records only.')} />
}

export function DescriptionSection({ state, reviewer, referenceDate }: { state: CourseAdminState; reviewer: string; referenceDate: string }) {
  const { t, fmt } = useI18n()
  const { description } = state
  const status = description?.status ?? 'none'
  const text = description && description.text ? (description.source === 'ai' ? t(description.text) : description.text) : ''
  const actions = (
    <>
      {status === 'review' && (
        <Button kind="out" size="sm" onClick={() => state.open('appr')}>
          {t('Approve text')}
        </Button>
      )}
      <Button kind="ghost" size="sm" onClick={() => state.open('desc')}>
        <Icon name="edit" size={14} strokeWidth={1.6} />
        {t('Edit')}
      </Button>
    </>
  )
  return (
    <Section title={t('Description')} actions={actions}>
      <div className={styles.description}>
        {status === 'review' && (
          <div>
            <Tag tone="ai">{t('Generated, to review')}</Tag>
          </div>
        )}
        {status === 'approved' && reviewer && (
          <div>
            <StateBadge state="Approved" label={t('Approved by {0} · {1}', reviewer, fmt.date(referenceDate))} />
          </div>
        )}
        {state.generating && (
          <Skeleton>
            <div className={styles.description}>
              <SkeletonBar width={100} />
              <SkeletonBar width={80} />
            </div>
          </Skeleton>
        )}
        {!state.generating && (text ? <p className={styles.descriptionText}>{text}</p> : <p className={styles.note}>{t('No description. Employees see only the title and the facts.')}</p>)}
        {description?.source === 'ai' && text && (
          <p className={styles.note}>{t('Based on the title, provider, duration, PIFOR mapping and IFCAM session names. The provider files have no description.')}</p>
        )}
        {description?.source === 'model' && text && <p className={styles.note}>{t('Based on the title, provider, category, duration and PIFOR mapping. The catalogue has no description.')}</p>}
      </div>
    </Section>
  )
}

function Stat({ state, value }: { state: StateKey; value: number }) {
  const { fmt } = useI18n()
  return (
    <div className={styles.stat}>
      <div className={styles.statValue}>{fmt.integer(value)}</div>
      <StateBadge state={state} />
    </div>
  )
}

function ObligationsBody({ obligations, open }: { obligations: CourseObligationsView; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  return (
    <div className={styles.body}>
      <div className={styles.stats}>
        <Stat state="Completed" value={obligations.completed} />
        <Stat state="Compliant" value={obligations.compliant} />
        <Stat state="At Risk" value={obligations.atRisk} />
        <Stat state="Non-Compliant" value={obligations.nonCompliant} />
      </div>
      <p className={styles.paragraph}>
        {`${t('Training compliance rate')} `}
        <NumButton onClick={() => open('obl')}>{rateText(obligations.ratePercent, fmt, t('N/A'))}</NumButton>
        {t(': {0} of {1} obligations are completed, compliant or at risk.', fmt.integer(obligations.countedAsCompliant), fmt.integer(obligations.total))}
      </p>
    </div>
  )
}

export function ObligationsSection({ detail, open }: { detail: CourseAdminDetail; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { obligations } = detail
  const note = obligations?.pifor
    ? t('{0} obligations from PIFOR {1}, computed for {2}', fmt.integer(obligations.total), obligations.pifor.code, fmt.date(obligations.referenceDate))
    : obligations && t('Reference date') + ' · ' + fmt.date(obligations.referenceDate)
  return (
    <Section title={t('Obligations')} note={note}>
      {obligations ? <ObligationsBody obligations={obligations} open={open} /> : <Muted>{t(detail.version === null ? 'None recorded' : 'No calculation yet')}</Muted>}
    </Section>
  )
}

function UsageRows({ usage, obligations, open }: { usage: CourseUsage; obligations: CourseObligations; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { enrolment, request } = usage
  return (
    <Rows>
      <Item
        title={t('PIFOR {0} · mandatory', obligations.code)}
        text={t('Required in all {0} training groups. People who join get it with a {1}-day initial deadline.', obligations.groups.length, obligations.initialDeadlineDays)}
        right={<NumButton onClick={() => open('obl')}>{t('{0} obligations', fmt.integer(obligations.total))}</NumButton>}
      />
      <Item
        title={t('Voluntary enrolment {0}', enrolment.id)}
        text={t('{0} enrolled on {1}. Voluntary enrolments stay outside compliance.', enrolment.person, fmt.date(enrolment.date))}
        right={<Muted>{t('No target date')}</Muted>}
      />
      <Item
        title={t('Request {0}', request.id)}
        text={t('{0} asked for it at {1} on {2}. Finance approved it on {3}.', request.person, t('{0} EUR', fmt.integer(request.costEur)), fmt.date(request.sent), fmt.date(request.approvedOn))}
        right={<StateBadge state="Approved" />}
      />
      <Item title={t('Learning paths')} text={t('Not a module of any learning path.')} right={<Muted>{t('None')}</Muted>} />
    </Rows>
  )
}

export function UsageSection({ detail, open }: { detail: CourseAdminDetail; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { usage, obligations } = detail
  if (usage && 'paths' in usage) {
    const counts = [
      { label: 'Requests', value: usage.requests },
      { label: 'Voluntary enrolments in Lighthouse', value: usage.voluntary },
      { label: 'Voluntary enrolments in imported files', value: usage.importedVoluntary },
      { label: 'Mandatory assignments', value: usage.mandatory },
      { label: 'Recommendations', value: usage.recommended },
    ]
    const items = counts.filter(({ value }) => value > 0).map(({ label, value }) => ({ label: t(label), value: fmt.integer(value) }))
    if (usage.piforCodes.length) items.push({ label: 'PIFOR', value: usage.piforCodes.join(', ') })
    if (usage.paths.length) items.push({ label: t('Learning paths'), value: usage.paths.join(', ') })
    return <Section title={t('Where it is used')}>{items.length ? <Lines items={items} /> : <Muted>{t('None recorded')}</Muted>}</Section>
  }
  return (
    <Section title={t('Where it is used')}>
      {usage && obligations?.pifor ? <UsageRows usage={usage} obligations={obligations.pifor} open={open} /> : <NotRecorded />}
    </Section>
  )
}

function ActivityRows({ activity }: { activity: CourseProviderActivity }) {
  const { t, fmt } = useI18n()
  const { extract, sessions } = activity
  const names = sessions.map((session) => `${session.name} (${fmt.integer(session.count)})`).join(', ')
  return (
    <Rows>
      <Item
        title={t('IFCAM activity extract')}
        text={t(
          '{0} registrations from {1} email addresses. {2} have a first completion date, from {3} to {4}.',
          fmt.integer(extract.registrations),
          fmt.integer(extract.emails),
          fmt.integer(extract.completions),
          fmt.date(extract.firstCompletion),
          fmt.date(extract.lastCompletion),
        )}
        right={<Muted>{t('Grouping code {0}', extract.groupingCode)}</Muted>}
      />
      {import.meta.env.VITE_DATA_SOURCE !== 'api' && (
        <Item
          title={t('Supplementary activity')}
          text={t('1 record, RQ006: Hugo Almeida at 50%, 1 h on 26/11/2026, evidence for request R006.')}
          right={<Muted>{t('1 record')}</Muted>}
        />
      )}
      <Item title={t('Session names in IFCAM')} text={`${names}.`} />
    </Rows>
  )
}

export function ActivitySection({ detail }: { detail: CourseAdminDetail }) {
  const { t } = useI18n()
  const { activity } = detail
  if (Array.isArray(activity)) {
    const labels = { IFCAM: 'IFCAM', LINKEDIN_LEARNING: 'LinkedIn Learning', PLURALSIGHT: 'Pluralsight', SUPPLEMENTARY: 'Supplementary activity' }
    return (
      <Section title={t('Activity in the provider files')}>
        {activity.length ? <Rows>{activity.map((row) => <Item key={row.provider} title={t(labels[row.provider])} text={t('Records: {0} · Completed: {1}', row.records, row.completed)} />)}</Rows> : <Muted>{t('None recorded')}</Muted>}
      </Section>
    )
  }
  return <Section title={t('Activity in the provider files')}>{activity ? <ActivityRows activity={activity} /> : <NotRecorded />}</Section>
}

function baselineItem(entry: CourseHistoryEntry, t: (key: string, ...values: (string | number)[]) => string): HistoryItem {
  if (entry.kind === 'descriptionGenerated') return { when: '', who: t('Lighthouse AI, from the course data · Baseline import'), what: t('Description generated, to review'), state: entry.state }
  if (entry.kind === 'piforLinked') return { when: '', who: t('PIFOR_Course_Mapping.csv · Baseline import'), what: t('Linked to PIFOR {0}', entry.code ?? ''), state: entry.state }
  return { when: '', who: t('Training_Catalogue.csv, row {0} · Baseline import', entry.row ?? ''), what: t('Added to the catalogue, active'), state: entry.state }
}

export function HistorySection({ detail, events }: { detail: CourseAdminDetail; events: HistoryItem[] }) {
  const { t } = useI18n()
  return (
    <Section title={t('History')}>
      <History items={[...events, ...detail.history.map((entry) => baselineItem(entry, t))]} />
    </Section>
  )
}
