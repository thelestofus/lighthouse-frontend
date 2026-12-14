import { NavLink } from 'react-router'
import { paths } from '../../../app/paths'
import type { TrainingTab } from '../../../app/paths'
import { cx } from '../../../lib/cx'
import { useI18n } from '../../../i18n/useI18n'
import type { MyTrainingTab, MyTrainingTabKey } from '../../../services/types/employee-learning'
import styles from './TrainingTabs.module.css'

export type TrainingPanel = MyTrainingTabKey | 'progress'

export const TAB_ROUTES: Record<TrainingPanel, TrainingTab> = {
  todo: 'todo',
  rec: 'recommended',
  vol: 'voluntary',
  path: 'path',
  done: 'completed',
  acc: 'access',
  progress: 'progress',
}

export function tabFromRoute(route: string | undefined): TrainingPanel {
  const found = (Object.keys(TAB_ROUTES) as TrainingPanel[]).find((key) => TAB_ROUTES[key] === route)
  return found ?? 'todo'
}

function Pill({ count, selected }: { count: number; selected: boolean }) {
  return <span className={cx(styles.pill, selected ? styles.pillSelected : styles.pillIdle)}>{count}</span>
}

function tabClass({ isActive }: { isActive: boolean }): string {
  return cx(styles.tab, isActive ? styles.active : cx(styles.idle, 'quiet'))
}

export function TrainingTabs({ tabs, labels }: { tabs: readonly MyTrainingTab[]; labels: Record<MyTrainingTabKey, string> }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t('Trainings')} className={styles.tabs}>
      {tabs.map((tab) => (
        <NavLink key={tab.key} to={paths.employee.training(TAB_ROUTES[tab.key])} end className={tabClass}>
          {({ isActive }) => (
            <>
              {labels[tab.key]}
              {tab.count > 0 && <Pill count={tab.count} selected={isActive} />}
            </>
          )}
        </NavLink>
      ))}
      <NavLink to={paths.employee.training('progress')} end className={tabClass}>
        {t('Progress')}
      </NavLink>
    </nav>
  )
}
