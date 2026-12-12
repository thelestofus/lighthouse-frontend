import { Drawer } from '../../../components/Drawer/Drawer'
import { Facts } from '../../../components/Layout/Blocks'
import { Tag } from '../../../components/Tag/Tag'
import { useI18n } from '../../../i18n/useI18n'
import type { ChangeTrace } from '../../../services/types/training-ops'
import styles from './Sync.module.css'

export function SyncTracePanel({ change, open, onClose }: { change: ChangeTrace; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  const movement = change.movementId === null ? t('Explained by the HR export') : t('Movement {0}', change.movementId)
  const source = change.sourceFile === null || change.sourceRow === null ? t('Source not available') : t('Source: {0}, row {1}', change.sourceFile, fmt.plain(change.sourceRow))
  return (
    <Drawer open={open} onClose={onClose} title={t('Where this value comes from')}>
      <div className={styles.panel}>
        <div>
          <div className={styles.panelId}>{change.externalId}</div>
          <div className={styles.panelField}>{t(change.field)}</div>
        </div>
        <div className={styles.tags}>
          <Tag>{t(change.cause)}</Tag>
          <Tag>{t(change.type)}</Tag>
        </div>
        <Facts
          items={[
            { label: t('Before'), value: t(change.before) },
            { label: t('After'), value: t(change.after) },
            { label: t('Cause'), value: t(change.cause) },
            { label: t('Movement'), value: movement },
            { label: t('Source'), value: source },
          ]}
        />
      </div>
    </Drawer>
  )
}
