import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import styles from './ErrorState.module.css'

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.error}>
      <div className={styles.title}>
        <Icon name="bang" tone="red" />
        {t('The data could not load')}
      </div>
      <div className={styles.text}>{t('Nothing was changed. Try again in a moment.')}</div>
      <Button kind="out" onClick={onRetry}>
        {t('Try again')}
      </Button>
    </div>
  )
}
