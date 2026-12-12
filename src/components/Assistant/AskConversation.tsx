import { useRef, useState } from 'react'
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

type Exchange = { id: number; key: string; typed: string | null }

export function AskConversation({ title, subtitle, placeholder, topics, fallback }: AskConversationProps) {
  const { t } = useI18n()
  const nextId = useRef(1)
  const [exchanges, setExchanges] = useState<Exchange[]>(() => (topics[0] ? [{ id: 0, key: topics[0].key, typed: null }] : []))
  const last = exchanges.at(-1)
  const add = (key: string, typed: string | null) => {
    const id = nextId.current++
    setExchanges((current) => [...current, { id, key, typed }])
  }
  const ask = (text: string) => {
    const question = normalize(text)
    if (!question) return
    const match = topics.find((candidate) => normalize(candidate.question) === question)
    if (match) {
      add(match.key, null)
      return
    }
    add('', text.trim())
  }
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <div className={styles.conversation}>
        {exchanges.map((exchange) => {
          const topic = topics.find((candidate) => candidate.key === exchange.key)
          return (
            <div key={exchange.id} className={styles.turn}>
              <div className={styles.bubble}>{exchange.typed ?? topic?.question}</div>
              {exchange.typed === null ? topic?.answer : fallback}
            </div>
          )
        })}
        <div>
          <div className={styles.tryLabel}>{t('Try')}</div>
          <div role="group" aria-label={t('Suggested questions')} className={styles.chips}>
            {topics.map((candidate) => {
              const on = last?.typed === null && candidate.key === last.key
              return (
                <Button key={candidate.key} kind="pill" aria-pressed={on} className={cx(on && styles.chipOn)} onClick={() => add(candidate.key, null)}>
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
