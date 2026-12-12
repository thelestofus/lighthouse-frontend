import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Lines } from '../../components/Layout/Blocks'
import { useI18n } from '../../i18n/useI18n'
import type { CatalogueAdmin, DuplicateTitleGroup } from '../../services/types/training-admin'
import styles from './Catalogue.module.css'

export type CataloguePanel = 'miss' | 'dup'

interface PanelProps {
  catalogue: CatalogueAdmin
  panel: CataloguePanel | null
  onClose: () => void
  onShowMissing: () => void
  onShowDuplicates: (title: string) => void
}

function MissingDurationPanel({ catalogue, onShow }: { catalogue: CatalogueAdmin; onShow: () => void }) {
  const { t } = useI18n()
  return (
    <EvidencePanel
      big={t('{0} courses', catalogue.missingDurationCount)}
      how={t('DurationHours is empty in the catalogue file. Lighthouse shows it as missing, never as 0, and these courses use the short-course warning window of 15 days.')}
      extra={
        <>
          <Lines items={catalogue.missingByProvider.map((item) => ({ label: item.provider, value: t('{0} of {1}', item.missing, item.total) }))} />
          <div>
            <Button kind="out" size="sm" onClick={onShow}>
              {t('Show these courses')}
            </Button>
          </div>
        </>
      }
      source={[t('Training_Catalogue.csv, column DurationHours')]}
    />
  )
}

function DuplicateTitlePanel({ group, onShow }: { group: DuplicateTitleGroup; onShow: (title: string) => void }) {
  const { t, fmt } = useI18n()
  const [first, second] = group.courses
  return (
    <EvidencePanel
      big={t('{0} courses', group.courses.length)}
      how={t('Same title once case and accents are ignored. Nothing is merged automatically: open both and deactivate one if it is a real duplicate.')}
      extra={
        <>
          <div className={styles.duplicateTitle}>{group.title}</div>
          <Lines
            items={group.courses.map((course) => ({
              label: course.id,
              value:
                course.durationHours === null
                  ? t('{0} · duration missing', course.provider)
                  : t('{0} · duration {1}', course.provider, fmt.duration(course.durationHours)),
            }))}
          />
          <div>
            <Button kind="out" size="sm" onClick={() => onShow(group.title)}>
              {t('Show both in the table')}
            </Button>
          </div>
        </>
      }
      source={first?.line == null || second?.line == null ? [] : [t('Training_Catalogue.csv, rows {0} and {1}', first.line, second.line)]}
    />
  )
}

export function CataloguePanels({ catalogue, panel, onClose, onShowMissing, onShowDuplicates }: PanelProps) {
  const { t } = useI18n()
  const title = panel === 'dup' ? t('Courses with the same title') : t('Courses without duration')
  return (
    <Drawer open={panel !== null} onClose={onClose} title={title}>
      {panel === 'miss' && <MissingDurationPanel catalogue={catalogue} onShow={onShowMissing} />}
      {panel === 'dup' && catalogue.duplicateGroup && <DuplicateTitlePanel group={catalogue.duplicateGroup} onShow={onShowDuplicates} />}
    </Drawer>
  )
}
