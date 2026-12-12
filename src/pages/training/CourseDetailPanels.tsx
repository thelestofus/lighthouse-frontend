import { Drawer } from '../../components/Drawer/Drawer'
import { rateText } from '../../lib/rate'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import type { CourseAdminDetail } from '../../services/types/training-admin'
import type { CoursePanel } from './CourseDetailSections'
import styles from './CourseDetail.module.css'

interface PanelsProps {
  detail: CourseAdminDetail
  panel: CoursePanel | null
  onClose: () => void
}

function DurationPanel({ detail }: { detail: CourseAdminDetail }) {
  const { t, fmt } = useI18n()
  const hours = detail.course.durationHours ?? 0
  return (
    <EvidencePanel
      big={fmt.duration(hours)}
      how={t(
        'DurationHours from the catalogue file, shown as {0} on screens. At most 20 h, so it is a short course: its obligations become At Risk {1} days before their target date.',
        fmt.duration(hours),
        detail.warningWindow.days,
      )}
      source={detail.course.line === null ? [] : [t('Training_Catalogue.csv, row {0}, column DurationHours', detail.course.line)]}
    />
  )
}

function ObligationsPanel({ detail }: { detail: CourseAdminDetail }) {
  const { t, fmt } = useI18n()
  const { obligations } = detail
  if (!obligations) return null
  const pifor = obligations.pifor
  const groups = pifor?.groups.join(', ')
  return (
    <EvidencePanel
      big={t('{0} obligations', fmt.integer(obligations.total))}
      how={pifor ? t(
        'One per active employee whose PIFOR training group requires {0}. All {1} groups require it. The target date is the IFCAM end of registration when there is one, otherwise {2} days after the entry or internalisation date. {3} active employees have an unknown business unit, so their eligibility is unresolved and they are not counted.',
        pifor.code,
        pifor.groups.length,
        pifor.initialDeadlineDays,
        pifor.unresolvedEmployees,
      ) : t('Reference date') + ' · ' + fmt.date(obligations.referenceDate)}
      extra={
        <>
          <Lines
            items={[
              { label: <StateBadge state="Completed" />, value: fmt.integer(obligations.completed) },
              { label: <StateBadge state="Compliant" />, value: fmt.integer(obligations.compliant) },
              { label: <StateBadge state="At Risk" />, value: fmt.integer(obligations.atRisk) },
              { label: <StateBadge state="Non-Compliant" />, value: fmt.integer(obligations.nonCompliant) },
              {
                label: t('Training compliance rate'),
                value: t('{0} ({1} of {2})', rateText(obligations.ratePercent, fmt, t('N/A')), fmt.integer(obligations.countedAsCompliant), fmt.integer(obligations.total)),
              },
            ]}
          />
          {pifor && <p className={styles.note}>{t(`Completed, Compliant and At Risk count as compliant. Groups: ${groups}.`)}</p>}
        </>
      }
      source={pifor ? [t('Obligations computed for {0} from the HR export, PIFOR_Course_Mapping.csv, the PIFOR training list and the IFCAM activity extract', fmt.date(obligations.referenceDate))] : []}
    />
  )
}

export function CourseDetailPanels({ detail, panel, onClose }: PanelsProps) {
  const { t } = useI18n()
  const title = panel === 'obl' ? t('Obligations for this course') : t('Duration')
  return (
    <Drawer open={panel !== null} onClose={onClose} title={title}>
      {panel === 'dur' && <DurationPanel detail={detail} />}
      {panel === 'obl' && <ObligationsPanel detail={detail} />}
    </Drawer>
  )
}
