import { Icon } from '../Icon/Icon'
import { useI18n } from '../../i18n/useI18n'
import styles from './CloseButton.module.css'

export interface CloseButtonProps {
  onClick: () => void
}

export function CloseButton({ onClick }: CloseButtonProps) {
  const { t } = useI18n()
  return (
    <button type="button" className={styles.close} onClick={onClick} aria-label={t('Close')}>
      <Icon name="close" size={16} strokeWidth={1.6} />
    </button>
  )
}
