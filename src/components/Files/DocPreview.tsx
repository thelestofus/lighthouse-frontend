import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import styles from './Files.module.css'

export interface DocPreviewProps {
  kind: ReactNode
  title: ReactNode
  person: ReactNode
  middle?: ReactNode
  lines: ReadonlyArray<readonly [ReactNode, ReactNode]>
}

export function DocPreview({ kind, title, person, middle, lines }: DocPreviewProps) {
  const { t } = useI18n()
  return (
    <div className={styles.stage}>
      <div className={styles.page}>
        <div className={styles.kind}>{kind}</div>
        <div className={styles.docTitle}>{title}</div>
        <div className={styles.docMuted}>{middle ?? t('awarded to')}</div>
        <div className={styles.person}>{person}</div>
        <div className={styles.docLines}>
          {lines.map(([label, value], index) => (
            <div key={index} className={styles.docLine}>
              <span className={styles.docMuted}>{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
