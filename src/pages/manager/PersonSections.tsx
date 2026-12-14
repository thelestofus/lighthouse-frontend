import { useMemo } from 'react'
import { Button } from '../../components/Button/Button'
import { CellLink, CellOpen, CellSub, DataTable, StaticTable, useTableState } from '../../components/DataTable'
import type { Column, TableFilter } from '../../components/DataTable'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Attachment } from '../../components/Files/Attachment'
import { Steps } from '../../components/Flow/Steps'
import type { FlowItem } from '../../components/Flow/flowStates'
import { Facts, TwoLine } from '../../components/Layout/Blocks'
import { NumButton } from '../../components/NumButton/NumButton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import { textSortValue } from '../../lib/sort'
import { providerLabel } from '../../services/types/employee-records'
import type { Obligation, ObligationKind, PersonCertification, PersonDetailRecord, PersonRecommendation, PersonRequest, PlatformAccess, RecoveryStep } from '../../services/types/manager'
import styles from './PersonDetail.module.css'

const STATE_RANK: Record<string, number> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3, Completed: 5 }
const KIND_ORDER: readonly ObligationKind[] = ['PIFOR', 'Mandatory', 'PIFOR + Mandatory', 'Certification']

const FILTERS: readonly TableFilter<Obligation>[] = [
  { id: 'st', value: (row) => row.state },
  { id: 'kind', value: (row) => row.kind },
]

interface RecoveryPlanProps {
  steps: RecoveryStep[]
  hours: number
  ranked: number
  onOpenHours: () => void
  coursePath?: (courseId: string) => string
}

export function RecoveryPlan({ steps, hours, ranked, onOpenHours, coursePath }: RecoveryPlanProps) {
  const { t, tr, fmt } = useI18n()
  const noFourth = steps.length === 4 && steps[3]?.durationHours === null
  return (
    <div className={styles.plan}>
      <ol className={styles.planList}>
        {steps.map((step, index) => (
          <li key={step.courseId} className={index === steps.length - 1 ? `${styles.planRow} ${styles.planRowLast}` : styles.planRow}>
            {step.rank ? (
              <span aria-hidden="true" className={styles.rank}>
                {step.rank}
              </span>
            ) : (
              <span aria-hidden="true" className={styles.rankNone} />
            )}
            <div className={styles.planMain}>
              <div className={styles.planTitle}>{coursePath ? <CellLink to={coursePath(step.courseId)}>{step.title}</CellLink> : step.title}</div>
              <div className={styles.planMeta}>{t('{0} · due {1}', step.provider, fmt.date(step.dueDate))}</div>
            </div>
            <span className={styles.planDuration}>{step.durationHours === null ? <span className={styles.muted}>{t('missing')}</span> : fmt.duration(step.durationHours)}</span>
          </li>
        ))}
      </ol>
      {(ranked >= 3 || noFourth) && (
        <div className={styles.planFoot}>
          {ranked >= 3 && <span>{tr('The first three take {0} in total.', <NumButton onClick={onOpenHours}>{fmt.duration(hours)}</NumButton>)}</span>}
          {noFourth && <span className={styles.muted}>{t('The fourth has no duration in the catalogue.')}</span>}
        </div>
      )}
    </div>
  )
}

export function ObligationsTable({ rows, name, onOpen }: { rows: Obligation[]; name: string; onOpen: (id: string) => void }) {
  const { t, fmt } = useI18n()
  const columns: Column<Obligation>[] = useMemo(
    () => [
      {
        id: 't',
        label: t('Training'),
        width: 43,
        sortValue: (row) => textSortValue(row.title),
        render: (row) => (
          <>
            <CellOpen onClick={() => onOpen(row.id)}>{row.title}</CellOpen>
            <CellSub>{`${t(row.kind)} · ${row.provider}`}</CellSub>
          </>
        ),
      },
      {
        id: 'd',
        label: t('Duration'),
        width: 13,
        numeric: true,
        sortValue: (row) => (row.durationHours === null ? null : Math.round(row.durationHours * 60)),
        render: (row) => (row.durationHours === null ? t('missing') : fmt.duration(row.durationHours)),
      },
      {
        id: 'due',
        label: t('Due'),
        width: 22,
        numeric: true,
        sortValue: (row) => Number(row.dueDate.replaceAll('-', '')),
        render: (row) => (
          <>
            {fmt.date(row.dueDate)}
            <CellSub>{t(row.deadlineOrigin)}</CellSub>
          </>
        ),
      },
      {
        id: 'st',
        label: t('State'),
        width: 22,
        sortValue: (row) => STATE_RANK[row.state] ?? 9,
        render: (row) => (
          <>
            <StateBadge state={row.state} />
            <CellSub>{row.completedOn ? t('On {0}', fmt.date(row.completedOn)) : row.daysUntilDue !== null ? t('Due in {0} days', row.daysUntilDue) : ''}</CellSub>
          </>
        ),
      },
    ],
    [t, fmt, onOpen],
  )
  const table = useTableState(rows, { columns, filters: FILTERS, sortKey: 'st' })
  const kinds = KIND_ORDER.filter((kind) => kind === 'PIFOR' || kind === 'Mandatory' || rows.some((row) => row.kind === kind))
  return (
    <DataTable
      table={table}
      columns={columns}
      minWidth={600}
      caption={t('Mandatory trainings of {0}', name)}
      filters={[
        { id: 'st', label: t('State'), allLabel: t('All states'), options: ['Non-Compliant', 'At Risk', 'Compliant', 'Completed'].map((state) => ({ value: state, label: t(state) })) },
        { id: 'kind', label: t('Kind'), allLabel: t('PIFOR and mandatory'), minWidth: 200, options: kinds.map((kind) => ({ value: kind, label: t(kind) })) },
      ]}
    />
  )
}

export function Certifications({ record, name, referenceDate, onView, onDownload }: { record: PersonDetailRecord; name: string; referenceDate: string; onView: (index: number) => void; onDownload: (certification: PersonCertification) => void }) {
  const { t, fmt } = useI18n()
  const certs = record.certifications
  const pending = certs.filter((cert) => cert.state === 'Pending')
  const expired = pending.find((cert) => cert.expires < referenceDate)
  if (certs.length === 0) return <EmptyState title={t('Certifications')} text={t('{0} has no certificates in the demo data.', name)} />
  return (
    <>
      <StaticTable
        columns={[
          { label: t('Certificate'), width: 34 },
          { label: t('Obtained'), width: 14 },
          { label: t('Expires'), width: 14 },
          { label: t('Role relevant'), width: 14 },
          { label: t('State'), width: 24 },
        ]}
        minWidth={600}
        rows={certs.map((cert) => [
          <TwoLine key="c" title={cert.title} sub={`${cert.issuer} · ${cert.id}`} />,
          fmt.date(cert.obtained),
          fmt.date(cert.expires),
          cert.roleRelevant ? t('Yes') : t('No'),
          <StateBadge key="s" state={cert.state} label={t(cert.stateLabel)} />,
        ])}
      />
      {certs.map((cert, index) => (
        <Attachment
          key={cert.id}
          name={cert.document.fileName}
          meta={t('Evidence for {0} · {1}', cert.id, cert.document.evidenceRef)}
          onView={() => onView(index)}
          onDownload={cert.hasEvidenceFile === false ? undefined : () => onDownload(cert)}
        />
      ))}
      {pending.length > 0 && (
        <p className={styles.small}>
          {expired
            ? t('A pending certificate creates no obligation before Training validation. This one also passed its expiry date on {0}.', fmt.date(expired.expires))
            : t('A pending certificate creates no obligation before Training validation.')}
        </p>
      )}
    </>
  )
}

function recommendationMeta(item: PersonRecommendation, t: (key: string, ...values: string[]) => string, date: (iso: string) => string): string {
  const parts = [item.provider ? providerLabel(item.provider) : null, item.recommendedOn ? t('recommended on {0}', date(item.recommendedOn)) : null]
  return parts.filter((part): part is string => part !== null).join(' · ')
}

export function Recommendations({ name, items, onRecommend, onOpen }: { name: string; items: PersonRecommendation[]; onRecommend: () => void; onOpen: (item: PersonRecommendation) => void }) {
  const { t, fmt } = useI18n()
  if (items.length > 0) {
    return (
      <div className={styles.recommendations}>
        <ul className={styles.planList}>
          {items.map((item, index) => (
            <li key={item.id} className={index === items.length - 1 ? `${styles.planRow} ${styles.planRowLast}` : styles.planRow}>
              <div className={styles.planMain}>
                <div className={styles.planTitle}>{item.courseId ? <CellOpen onClick={() => onOpen(item)}>{item.title}</CellOpen> : item.title}</div>
                <div className={styles.planMeta}>{recommendationMeta(item, t, fmt.date)}</div>
              </div>
              <span className={item.accepted ? styles.accepted : styles.muted}>{item.accepted ? t('Accepted') : t('Waiting to accept')}</span>
            </li>
          ))}
        </ul>
        <div>
          <Button kind="out" size="sm" onClick={onRecommend}>
            {t('Recommend another course')}
          </Button>
        </div>
      </div>
    )
  }
  return (
    <EmptyState
      title={t('No recommendations yet')}
      text={t('Recommendations are optional and never change compliance. {0} sees recommendations in My training.', name)}
      action={
        <Button kind="out" onClick={onRecommend}>
          {t('Recommend a course')}
        </Button>
      }
    />
  )
}

export function RequestCard({ request }: { request: PersonRequest }) {
  const { t, fmt } = useI18n()
  const labels: Record<string, string> = { Manager: t('Manager'), Training: t('Training'), Finance: t('Finance') }
  const items: FlowItem[] = request.steps.map((step) => {
    const date = step.date ? fmt.date(step.date) : ''
    const rejected = request.steps.some((other) => other.status === 'no')
    const locked = step.role === 'Finance' ? t('After Training · paid request') : t('After the Manager')
    const skipped = rejected ? t('Not needed after a rejection') : t('Not needed, the course is free')
    const who = { done: t('Approved {0}', date), now: t('Waiting since {0}', date), no: t('Rejected {0}', date), locked, skip: skipped }[step.status]
    return { name: labels[step.role] ?? step.role, state: step.status, who }
  })
  return (
    <div className={styles.request}>
      <div className={styles.requestHead}>
        <div>
          <div className={styles.requestTitle}>{`${request.id} · ${request.courseTitle}`}</div>
          <div className={styles.planMeta}>{t('{0} · {1} · sent {2}', t(request.type), fmt.money(request.cost.amount, request.cost.currency), fmt.date(request.sent))}</div>
        </div>
        <StateBadge state={request.state} label={t(request.status)} />
      </div>
      <Steps items={items} />
    </div>
  )
}

export function PlatformAccessFacts({ access, name, note }: { access: PlatformAccess[]; name: string; note: string | null | undefined }) {
  const { t, fmt } = useI18n()
  const text = note === undefined ? t('Media update, Project Management Foundations: Budgets and SQL Essential Training are LinkedIn courses. No LinkedIn Learning licence record exists for {0}.', name) : note && t(note, name)
  return (
    <>
      <Facts
        items={access.map((item) => ({
          label: item.platform,
          value: (
            <>
              <StateBadge state={item.state} />
              {item.renewsOn && <CellSub>{t('Renews {0}', fmt.date(item.renewsOn))}</CellSub>}
            </>
          ),
        }))}
      />
      {text && <p className={styles.small}>{text}</p>}
    </>
  )
}
