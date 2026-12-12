import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useAskAssistant } from '../../hooks/useAskAssistant'
import type { AskProblem, AskTurn } from '../../hooks/useAskAssistant'
import { useI18n } from '../../i18n/useI18n'
import type { AskReply } from '../../services/types/ask'
import { Button } from '../Button/Button'
import { PageHeader } from '../Layout/PageHeader'
import { AIAnswer } from './AIAnswer'
import { AskThinking } from './AskThinking'
import { Composer } from './Composer'
import styles from './AskConversation.module.css'

export interface LiveAskProps {
  title: string
  placeholder: string
  suggestions: readonly string[]
  proposal?: (reply: AskReply) => ReactNode
}

function questionFrom(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('question' in state)) return ''
  return typeof state.question === 'string' ? state.question : ''
}

function ProblemText({ problem }: { problem: AskProblem }) {
  const { t } = useI18n()
  const texts = {
    wait: t('The assistant is busy. You can ask again in {0} seconds.', problem.kind === 'wait' ? problem.seconds : 0),
    unavailable: t('The assistant is not available right now. Nothing was changed. Try again in a moment.'),
    timeout: t('The assistant did not answer in time. Nothing was changed. Try again.'),
    forbidden: t('This account cannot use the assistant.'),
    invalid: t('The question was refused. Rephrase it and try again.'),
    changed: t('The answer could not load. Try again.'),
    notFound: t('The answer could not load. Try again.'),
    failed: t('The answer could not load. Try again.'),
  }
  return <p role="alert" className={styles.problem}>{texts[problem.kind]}</p>
}

function Answer({ reply, proposal }: { reply: AskReply; proposal?: LiveAskProps['proposal'] }) {
  const { t, fmt } = useI18n()
  const trace = reply.evidence.map((item) => (item.sources.length > 0 ? t('{0} · {1} records', item.label, item.sources.length) : item.label))
  const scope = reply.dataAsOf ? t('Data as of {0}', fmt.date(reply.dataAsOf)) : t('Data date not available')
  return <AIAnswer paragraphs={reply.paragraphs} blocks={proposal?.(reply)} trace={trace} scope={scope} />
}

function Turn({ turn, proposal, onRetry }: { turn: AskTurn; proposal?: LiveAskProps['proposal']; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div key={turn.question} className={styles.turn}>
      <div className={styles.bubble}>{turn.question}</div>
      {turn.status === 'asking' && <AskThinking />}
      {turn.status === 'answered' && <Answer reply={turn.reply} proposal={proposal} />}
      {turn.status === 'failed' && (
        <div className={styles.failed}>
          <ProblemText problem={turn.problem} />
          <div>
            <Button kind="out" onClick={onRetry}>
              {t('Try again')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function LiveAsk({ title, placeholder, suggestions, proposal }: LiveAskProps) {
  const { t } = useI18n()
  const { state } = useLocation()
  const { turn, ask } = useAskAssistant()
  const started = useRef(false)
  const busy = turn?.status === 'asking'

  useEffect(() => {
    const question = questionFrom(state)
    if (question === '' || started.current) return
    started.current = true
    void ask(question)
  })

  return (
    <>
      <PageHeader title={title} />
      <div className={styles.conversation}>
        {turn && <Turn turn={turn} proposal={proposal} onRetry={() => void ask(turn.question)} />}
        <div>
          <div className={styles.tryLabel}>{t('Try')}</div>
          <div role="group" aria-label={t('Suggested questions')} className={styles.chips}>
            {suggestions.map((question) => (
              <Button key={question} kind="pill" disabled={busy} onClick={() => void ask(question)}>
                {question}
              </Button>
            ))}
          </div>
        </div>
      </div>
      <Composer placeholder={placeholder} onSubmit={(text) => void ask(text)} />
    </>
  )
}
