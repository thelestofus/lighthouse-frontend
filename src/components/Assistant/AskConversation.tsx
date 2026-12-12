import { useState } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Button } from '../Button/Button'
import { PageHeader } from '../Layout/PageHeader'
import { Composer } from './Composer'
import styles from './AskConversation.module.css'

export interface AskTopic {
  key: string
  question: string
  answer: ReactNode
}

export interface AskConversationProps {
  title: string
  subtitle?: ReactNode
  placeholder: string
  topics: readonly AskTopic[]
  fallback: ReactNode
}

function normalize(text: string): string {
  return text.trim().replace(/[?\s]+$/, '').toLowerCase()
}

export function AskConversation({ title, subtitle, placeholder, topics, fallback }: AskConversationProps) {
  const { t } = useI18n()
  const [chosen, setChosen] = useState(topics[0]?.key ?? '')
  const [typed, setTyped] = useState<string | null>(null)
  const topic = topics.find((candidate) => candidate.key === chosen) ?? topics[0]
  const select = (key: string) => {
    setTyped(null)
    setChosen(key)
  }
  const ask = (text: string) => {
    const question = normalize(text)
    if (!question) return
    const match = topics.find((candidate) => normalize(candidate.question) === question)
    if (match) {
      select(match.key)
      return
    }
    setTyped(text.trim())
  }
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className={styles.conversation}>
        <div key={typed ?? topic?.key} className={styles.turn}>
          <div className={styles.bubble}>{typed ?? topic?.question}</div>
          {typed === null ? topic?.answer : fallback}
        </div>
        <div>
          <div className={styles.tryLabel}>{t('Try')}</div>
          <div role="group" aria-label={t('Suggested questions')} className={styles.chips}>
            {topics.map((candidate) => {
              const on = typed === null && candidate.key === topic?.key
              return (
                <Button key={candidate.key} kind="pill" aria-pressed={on} className={cx(on && styles.chipOn)} onClick={() => select(candidate.key)}>
                  {candidate.question}
                </Button>
              )
            })}
          </div>
        </div>
      </div>
      <Composer placeholder={placeholder} onSubmit={ask} />
    </>
  )
}
