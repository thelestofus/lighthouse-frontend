import { LiveAsk } from '../../components/Assistant/LiveAsk'
import type { LiveAskProps } from '../../components/Assistant/LiveAsk'
import { useI18n } from '../../i18n/useI18n'
import styles from './LiveAssistantPage.module.css'

export function LiveAssistantPage(props: LiveAskProps) {
  const { t } = useI18n()
  return (
    <div className={styles.page}>
      <title>{t('Lighthouse · Assistant')}</title>
      <LiveAsk {...props} />
    </div>
  )
}
