import { paths } from '../../../app/paths'
import { CellLink, CellMuted, CellSub, StaticTable } from '../../../components/DataTable'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import widths from '../../../styles/widths.module.css'
import type { LearningPath } from '../../../services/types/employee-learning'
import styles from './MyTraining.module.css'

export function PathPanel({ path, openEvidence }: { path: LearningPath; openEvidence: (evidenceId: string) => void }) {
  const { t, fmt } = useI18n()
  const rows = path.modules.map((module) => [
    <>
      <CellLink to={paths.employee.course(module.courseId)}>{module.title}</CellLink>
      <CellSub>{t('Module {0} · {1} · Mandatory', module.number, module.code)}</CellSub>
    </>,
    module.provider,
    <StateBadge state={module.state} />,
    module.completedOn ? fmt.date(module.completedOn) : <CellMuted>{t('Not yet')}</CellMuted>,
    module.evidence ? t(module.evidence) : <CellMuted>{t('None')}</CellMuted>,
  ])
  return (
    <>
      <div className={styles.pathCard}>
        <div className={styles.pathHead}>
          <div>
            <div className={styles.pathTitle}>{path.title}</div>
            <CellSub>{t('{0} · {1} mandatory modules · assigned {2} · due {3}', path.id, path.mandatoryModules, fmt.date(path.assignedOn), fmt.date(path.dueOn))}</CellSub>
          </div>
          <StateBadge state={path.state} />
        </div>
        <div className={styles.pathProgress}>
          <div aria-hidden="true" className={styles.pathTrack}>
            <div className={cx(styles.pathBar, widths[`w${path.percent}`])} />
          </div>
          <span>
            <NumButton onClick={() => openEvidence(path.evidenceId)}>{fmt.percent(path.percent, 0)}</NumButton>
            {` ${t('· {0} of {1} mandatory modules completed', path.completedModules, path.mandatoryModules)}`}
          </span>
        </div>
        <StaticTable
          variant="plain"
          columns={[
            { label: t('Module'), width: 38 },
            { label: t('Provider'), width: 16 },
            { label: t('Status'), width: 14 },
            { label: t('Completed on'), width: 13 },
            { label: t('Evidence'), width: 19 },
          ]}
          rows={rows}
        />
      </div>
      <p className={styles.footnote}>{t('The path is complete only when all {0} mandatory modules are complete. Each module counts once, even with several activities.', path.mandatoryModules)}</p>
    </>
  )
}
