import { Link } from 'react-router'
import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, DataTable, useTableState } from '../../../components/DataTable'
import type { Column, FilterControl } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useReturnState } from '../../../hooks/useReturnState'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import { distinctValues, toOptions } from '../../../lib/options'
import { textSortValue } from '../../../lib/sort'
import widths from '../../../styles/widths.module.css'
import type { LearningPath, PathModule } from '../../../services/types/employee-learning'
import styles from './MyTraining.module.css'

const SEARCH_KEYS = ['title', 'code', 'provider'] as const

function EvidenceCell({ module }: { module: PathModule }) {
  const { t } = useI18n()
  if (module.completion) {
    return (
      <>
        {t('Activity {0}', module.completion.activityId)}
        {module.completion.count > 1 && <CellSub>{t('{0} activities, counted once', module.completion.count)}</CellSub>}
      </>
    )
  }
  return module.evidence ? t(module.evidence) : <CellMuted>{t('None')}</CellMuted>
}

function useCourseColumns(): Column<PathModule>[] {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  return [
    {
      id: 'course',
      label: t('Course'),
      width: 38,
      render: (module) => (
        <>
          <CellLink to={paths.employee.course(module.courseId)} state={back}>{module.title}</CellLink>
          <CellSub>{module.code}{module.mandatory === false && ' · ' + t('Optional')}</CellSub>
        </>
      ),
      sortValue: (module) => module.number,
    },
    { id: 'provider', label: t('Provider'), width: 16, render: (module) => module.provider, sortValue: (module) => textSortValue(module.provider) },
    { id: 'status', label: t('Status'), width: 14, render: (module) => <StateBadge state={module.state} />, sortValue: (module) => textSortValue(module.state) },
    {
      id: 'completedOn',
      label: t('Completed on'),
      width: 13,
      render: (module) => (module.completedOn ? fmt.date(module.completedOn) : <CellMuted>{t('Not yet')}</CellMuted>),
      sortValue: (module) => module.completedOn,
    },
    {
      id: 'evidence',
      label: t('Evidence'),
      width: 19,
      render: (module) => <EvidenceCell module={module} />,
      sortValue: (module) => textSortValue(module.completion?.activityId ?? module.evidence ?? ''),
    },
  ]
}

function PathCourses({ path }: { path: LearningPath }) {
  const { t } = useI18n()
  const columns = useCourseColumns()
  const back = useReturnState()
  const filters: FilterControl[] = [
    { id: 'status', label: t('Status'), allLabel: t('All statuses'), options: toOptions(distinctValues(path.modules, (module) => module.state), t), minWidth: 170 },
    { id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: toOptions(distinctValues(path.modules, (module) => module.provider)), minWidth: 180 },
  ]
  const table = useTableState(path.modules.map((module) => ({ ...module, id: module.code })), {
    columns,
    searchKeys: SEARCH_KEYS,
    filters: [
      { id: 'status', value: (module) => module.state },
      { id: 'provider', value: (module) => module.provider },
    ],
    sortKey: 'course',
    pageSize: path.modules.length,
  })
  return (
    <DataTable
      table={table}
      columns={columns}
      caption={t('Courses in this path')}
      searchPlaceholder={t('Search courses')}
      filters={filters}
      rowTarget={(module) => ({ href: paths.employee.course(module.courseId), state: back })}
    />
  )
}

export function PathPanel({ path, openEvidence }: { path: LearningPath; openEvidence: (evidenceId: string) => void }) {
  const { t, tr, fmt } = useI18n()
  const back = useReturnState()
  const next = path.modules.find((module) => module.mandatory !== false && module.completedOn === null)
  return (
    <>
      <div className={styles.pathCard}>
        <div className={styles.pathHead}>
          <div className={styles.pathSummary}>
            <h2 className={styles.pathTitle}>{path.title}</h2>
            <p className={styles.pathMeta}>
              {tr(
                '{0} of {1} courses completed · {2} · Due on {3}',
                fmt.integer(path.completedModules),
                fmt.integer(path.mandatoryModules),
                <NumButton onClick={() => openEvidence(path.evidenceId)}>{path.percent === null ? t('N/A') : fmt.percent(path.percent, 0)}</NumButton>,
                fmt.date(path.dueOn),
              )}
            </p>
            {next && (
              <p className={styles.pathNext}>
                {tr(
                  'Next course: {0}',
                  <Link to={paths.employee.course(next.courseId)} state={back} className={styles.pathNextLink}>
                    {next.title}
                  </Link>,
                )}
              </p>
            )}
          </div>
          <StateBadge state={path.state} />
        </div>
        <div aria-hidden="true" className={styles.pathTrack}>
          <div className={cx(styles.pathBar, widths[`w${path.percent ?? 0}`])} />
        </div>
        <h3 className={styles.pathListTitle}>{t('Courses in this path')}</h3>
        <PathCourses path={path} />
      </div>
      <p className={styles.footnote}>{t('The path is complete only when all {0} mandatory courses are complete. Each course counts once, even with several activities.', path.mandatoryModules)}</p>
    </>
  )
}
