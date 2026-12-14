import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import { Button } from './Button'
import type { ButtonProps } from './Button'
import styles from './PrintButton.module.css'

export function PrintButton({ kind }: Pick<ButtonProps, 'kind'>) {
  const { t } = useI18n()
  return (
    <Button kind={kind} className={styles.screenOnly} onClick={() => window.print()}>
      <Icon name="download" />
      {t('Print or save as PDF')}
    </Button>
  )
}
