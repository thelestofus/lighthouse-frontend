import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { useI18n } from '../../../i18n/useI18n'
import type { ChangeLine } from './rulesForm'
import styles from './Rules.module.css'

interface ChangeListProps {
  lines: ChangeLine[]
}

function ChangeList({ lines }: ChangeListProps) {
  return (
    <ul className={styles.changes}>
      {lines.map((line) => (
        <li key={line.label} className={styles.change}>
          <span className={styles.changeLabel}>{line.label}</span>
          <span className={styles.changeValue}>{line.value}</span>
        </li>
      ))}
    </ul>
  )
}

interface SaveDialogProps {
  open: boolean
  busy: boolean
  lines: ChangeLine[]
  impact: string | null
  onClose: () => void
  onConfirm: () => void
}

export function SaveDialog({ open, busy, lines, impact, onClose, onConfirm }: SaveDialogProps) {
  const { t } = useI18n()
  const hasChanges = lines.length > 0
  const footer = (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      {hasChanges && <Button busy={busy} onClick={onConfirm}>
          {t('Save changes')}
        </Button>}
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('Save these changes?')} footer={footer}>
      {hasChanges ? (
        <>
          <p className={styles.paragraph}>{t('These values change when you save.')}</p>
          <ChangeList lines={lines} />
          {impact && (
            <div className={styles.impact}>
              <Icon name="spark" size={16} strokeWidth={1.5} />
              <span>{impact}</span>
            </div>
          )}
        </>
      ) : (
        <p className={styles.paragraph}>{t('Nothing differs from the saved values, so there is nothing to save.')}</p>
      )}
    </Modal>
  )
}

interface RestoreDialogProps {
  open: boolean
  busy: boolean
  lines: ChangeLine[]
  onClose: () => void
  onConfirm: () => void
}

export function RestoreDialog({ open, busy, lines, onClose, onConfirm }: RestoreDialogProps) {
  const { t } = useI18n()
  const footer = (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button busy={busy} onClick={onConfirm}>
        {t('Restore defaults')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('Restore the defaults?')} footer={footer}>
      {lines.length > 0 ? (
        <>
          <p className={styles.paragraph}>{t('The reference date and the parameters go back to the default values. This replaces what is saved now.')}</p>
          <ChangeList lines={lines} />
        </>
      ) : (
        <p className={styles.paragraph}>{t('Everything already matches the defaults. The saved values are the baseline.')}</p>
      )}
    </Modal>
  )
}
