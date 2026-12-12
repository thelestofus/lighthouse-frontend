import { useI18n } from '../../../i18n/useI18n'
import styles from './Rules.module.css'

interface LastChangedProps {
  changedBy: string | null
  changedAt: string | null
}

export function LastChanged({ changedBy, changedAt }: LastChangedProps) {
  const { t, fmt } = useI18n()
  if (changedBy === null || changedAt === null) return <div className={styles.hint}>{t('The default values were never changed.')}</div>
  return <div className={styles.hint}>{t('Last changed by {0} on {1}', changedBy, `${fmt.date(changedAt)} ${fmt.time(changedAt)}`)}</div>
}
