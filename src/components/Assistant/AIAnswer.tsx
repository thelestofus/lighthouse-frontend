import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './Assistant.module.css'

export interface AIAnswerProps {
  paragraphs: readonly ReactNode[]
  body?: ReactNode
  blocks?: ReactNode
  trace?: readonly ReactNode[]
  scope: ReactNode
  feedback?: ReactNode
}

export function AnswerParagraph({ children }: { children: ReactNode }) {
  return <p className={styles.paragraph}>{children}</p>
}

export function AIAnswer({ paragraphs, body, blocks, trace = [], scope, feedback }: AIAnswerProps) {
  const { t } = useI18n()
  const traceId = useId()
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.answer}>
      {paragraphs.map((paragraph, index) => (
        <AnswerParagraph key={index}>{paragraph}</AnswerParagraph>
      ))}
      {body}
      {blocks}
      <div className={styles.footer}>
        <p className={styles.scope}>{scope}</p>
        {trace.length > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <button type="button" className={styles.traceToggle} aria-expanded={open} aria-controls={traceId} onClick={() => setOpen(!open)}>
              {t('How I got this')}
              <Icon name="chevronDown" size={12} strokeWidth={1.8} className={styles.chevron} />
            </button>
          </>
        )}
        {feedback && <div className={styles.feedback}>{feedback}</div>}
      </div>
      {trace.length > 0 && (
        <ul id={traceId} hidden={!open} className={styles.traceList}>
          {trace.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
