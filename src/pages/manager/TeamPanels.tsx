import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { useI18n } from '../../i18n/useI18n'
import type { Team as TeamData, TeamRow } from '../../services/types/manager'
import styles from './Team.module.css'

export type TeamPanel = 'eight' | 'hours'

export function TeamPanels({ team, panel, close }: { team: TeamData; panel: TeamPanel | null; close: () => void }) {
  const { t, fmt } = useI18n()
  const { summary, fastest } = team
  const reference = fmt.date(team.referenceDate)
  const missing = (row: TeamRow) => (row.missingDurations > 0 ? t('{0} + 1 missing', fmt.duration(row.overdueHours)) : fmt.duration(row.overdueHours))
  const sources = [t('Obligations on {0}, direct reports of {1}', reference, team.manager), t('Training_Catalogue.csv, DurationHours')]
  const groupText = (group: (typeof summary.hoursGroups)[number]) => {
    if (group.kind === 'under') return t('under {0} h each', group.hours)
    if (group.kind === 'each') return t('{0} each', fmt.duration(group.hours))
    return t('{0} to {1} each', fmt.duration(group.from), fmt.duration(group.to))
  }
  const peopleTotal = fastest.length
  return (
    <Drawer open={panel !== null} onClose={close} title={t('Where this comes from')}>
      {panel === 'eight' && (
        <EvidencePanel
          big={t('{0} people', peopleTotal)}
          how={t('Non-Compliant direct reports whose overdue trainings add up to less than {0} hours, using catalogue durations.', summary.fastestThresholdHours)}
          extra={<Lines items={fastest.map((row) => ({ label: row.name, value: <span className={styles.hoursLine}>{missing(row)}</span> }))} />}
          source={sources}
        />
      )}
      {panel === 'hours' && (
        <EvidencePanel
          big={fmt.duration(summary.totalOverdueHours)}
          how={t(
            'Sum of the catalogue duration of every overdue obligation of the {0} Non-Compliant direct reports. {1} obligations have no duration and are not counted.',
            team.stateCounts[0]?.count ?? 0,
            summary.obligationsWithoutDuration,
          )}
          extra={<Lines items={summary.hoursGroups.map((group) => ({ label: t('{0} people', group.people), value: <span className={styles.hoursLine}>{groupText(group)}</span> }))} />}
          source={sources}
        />
      )}
    </Drawer>
  )
}
