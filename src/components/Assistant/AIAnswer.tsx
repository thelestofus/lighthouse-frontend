import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import styles from './Assistant.module.css'

export interface AIAnswerProps {
  paragraphs: readonly ReactNode[]
  body?: ReactNode
  blocks?: ReactNode
  trace?: readonly ReactNode[]
  scope: ReactNode
}

export function AnswerParagraph({ children }: { children: ReactNode }) {
  return <p className={styles.paragraph}>{children}</p>
}

export function AIAnswer({ paragraphs, body, blocks, trace = [], scope }: AIAnswerProps) {
  const { t } = useI18n()
  return (
    <div className={styles.answer}>
      {paragraphs.map((paragraph, index) => (
        <AnswerParagraph key={index}>{paragraph}</AnswerParagraph>
      ))}
      {body}
      {blocks}
      {trace.length > 0 && (
        <details className={styles.trace}>
          <summary className={styles.summary}>{t('How I got this')}</summary>
          <ul className={styles.traceList}>
            {trace.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ul>
        </details>
      )}
      <p className={styles.scope}>{scope}</p>
    </div>
  )
}
