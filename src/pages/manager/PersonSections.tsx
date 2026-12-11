import { useMemo } from 'react'
import { Button } from '../../components/Button/Button'
import { CellOpen, CellSub, DataTable, StaticTable, useTableState } from '../../components/DataTable'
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
import type { Obligation, PersonDetailRecord, PersonRequest, PlatformAccess, RecoveryStep } from '../../services/types/manager'
import styles from './PersonDetail.module.css'

const STATE_RANK: Record<string, number> = { 'Non-Compliant': 1, 'At Risk': 2, Compliant: 3, Completed: 5 }
const FILTERS: readonly TableFilter<Obligation>[] = [
  { id: 'st', value: (row) => row.state },
  { id: 'kind', value: (row) => row.kind },
]

export function RecoveryPlan({ steps, hours, onOpenHours }: { steps: RecoveryStep[]; hours: number; onOpenHours: () => void }) {
  const { t, tr, fmt } = useI18n()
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
              <div className={styles.planTitle}>{step.title}</div>
              <div className={styles.planMeta}>{t('{0} · due {1}', step.provider, fmt.date(step.dueDate))}</div>
            </div>
            <span className={styles.planDuration}>{step.durationHours === null ? <span className={styles.muted}>{t('missing')}</span> : fmt.duration(step.durationHours)}</span>
          </li>
        ))}
      </ol>
      <div className={styles.planFoot}>
        <span>{tr('The first three take {0} in total.', <NumButton onClick={onOpenHours}>{fmt.duration(hours)}</NumButton>)}</span>
        <span className={styles.muted}>{t('The fourth has no duration in the catalogue.')}</span>
      </div>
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
  return (
    <DataTable
      table={table}
      columns={columns}
      minWidth={600}
      caption={t('Obligations of {0}', name)}
      filters={[
        { id: 'st', label: t('State'), allLabel: t('All states'), options: ['Non-Compliant', 'At Risk', 'Compliant', 'Completed'].map((state) => ({ value: state, label: t(state) })) },
        { id: 'kind', label: t('Kind'), allLabel: t('PIFOR and mandatory'), minWidth: 200, options: ['PIFOR', 'Mandatory'].map((kind) => ({ value: kind, label: t(kind) })) },
      ]}
    />
  )
}

export function Certifications({ record, onView, onDownload }: { record: PersonDetailRecord; onView: (index: number) => void; onDownload: (fileName: string) => void }) {
  const { t, fmt } = useI18n()
  const certs = record.certifications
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
          onDownload={() => onDownload(cert.document.fileName)}
        />
      ))}
      <p className={styles.small}>{t('A pending certificate creates no obligation before Training validation. This one also passed its expiry date on 01/12/2026.')}</p>
    </>
  )
}

export function Recommendations({ name, onRecommend }: { name: string; onRecommend: () => void }) {
  const { t } = useI18n()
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
    const who = step.status === 'done' ? t('Approved {0}', date) : step.status === 'now' ? t('Waiting since {0}', date) : t('Not needed, the course is free')
    return { name: labels[step.role] ?? step.role, state: step.status, who }
  })
  return (
    <div className={styles.request}>
      <div className={styles.requestHead}>
        <div>
          <div className={styles.requestTitle}>{`${request.id} · ${request.courseTitle}`}</div>
          <div className={styles.planMeta}>{t('Course · {0} · sent {1}', fmt.money(request.cost.amount, request.cost.currency), fmt.date(request.sent))}</div>
        </div>
        <StateBadge state={request.state} label={t(request.status)} />
      </div>
      <Steps items={items} />
    </div>
  )
}

export function PlatformAccessFacts({ access, name }: { access: PlatformAccess[]; name: string }) {
  const { t, fmt } = useI18n()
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
      <p className={styles.small}>{t('Media update, Project Management Foundations: Budgets and SQL Essential Training are LinkedIn courses. No LinkedIn Learning licence record exists for {0}.', name)}</p>
    </>
  )
}
