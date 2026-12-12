import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import styles from './Evidence.module.css'

export interface EvidencePanelProps {
  big: ReactNode
  how: ReactNode
  source: readonly ReactNode[]
  extra?: ReactNode
  lead?: ReactNode
}

export function EvidencePanel({ big, how, source, extra, lead }: EvidencePanelProps) {
  const { t } = useI18n()
  return (
    <div className={styles.panel}>
      <div className={styles.big}>{big}</div>
      {lead}
      <div>
        <div className={styles.label}>{t('How it is calculated')}</div>
        <div>{how}</div>
      </div>
      {extra}
      {source.length > 0 && (
        <div>
          <div className={styles.label}>{t('Source')}</div>
          <div>
            {source.map((line, index) => (
              <Fragment key={index}>
                {index > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
