import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router'
import { useAskAssistant } from '../../hooks/useAskAssistant'
import { useFollowBottom } from '../../hooks/useFollowBottom'
import { useConversations } from '../../hooks/useConversations'
import { useHistoryPanel } from '../../hooks/useHistoryPanel'
import type { AskProblem, AskTurn } from '../../hooks/useAskAssistant'
import { useI18n } from '../../i18n/useI18n'
import type { AskReply } from '../../services/types/ask'
import type { ConversationSummary } from '../../services/types/assistant-conversations'
import { cx } from '../../lib/cx'
import { nextQuestions } from '../../lib/nextQuestions'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { PageHeader } from '../Layout/PageHeader'
import { AIAnswer } from './AIAnswer'
import { AnswerContent } from './AnswerContent'
import answerStyles from './AnswerContent.module.css'
import { tableRequestIds } from '../../lib/answerMarkdown'
import { AskActivity } from './AskActivity'
import { Composer } from './Composer'
import { ConversationHistory } from './ConversationHistory'
import { RequestDecisions } from './RequestDecisions'
import styles from './AskConversation.module.css'
import layout from './LiveAsk.module.css'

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

function OtherDecisions({ reply }: { reply: AskReply }) {
  const { t } = useI18n()
  const shown = tableRequestIds(reply.paragraphs)
  const others = reply.decisions.filter((request) => !shown.has(request.requestId))
  if (others.length === 0) return null
  if (others.length === reply.decisions.length) return <RequestDecisions requests={others} />
  return (
    <details className={answerStyles.more}>
      <summary className={answerStyles.moreSummary}>{t(others.length === 1 ? 'Decide 1 more request' : 'Decide {0} more requests', others.length)}</summary>
      <div className={answerStyles.moreBody}><RequestDecisions requests={others} /></div>
    </details>
  )
}

function Blocks({ reply, proposal }: { reply: AskReply; proposal?: LiveAskProps['proposal'] }) {
  return (
    <>
      {proposal?.(reply)}
      <OtherDecisions reply={reply} />
    </>
  )
}

function Answer({ reply, proposal }: { reply: AskReply; proposal?: LiveAskProps['proposal'] }) {
  const { t, fmt } = useI18n()
  const trace = reply.evidence.map((item) => (item.sources.length > 0 ? t('{0} · {1} records', item.label, item.sources.length) : item.label))
  const scope = reply.dataAsOf ? t('Data as of {0}', fmt.date(reply.dataAsOf)) : t('Data date not available')
  return <AIAnswer paragraphs={[]} body={<AnswerContent lines={reply.paragraphs} decisions={reply.decisions} />} blocks={<Blocks reply={reply} proposal={proposal} />} trace={trace} scope={scope} />
}

function Turn({ turn, proposal, onRetry }: { turn: AskTurn; proposal?: LiveAskProps['proposal']; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.turn}>
      <div className={styles.bubble}>{turn.question}</div>
      {turn.status === 'asking' && <AskActivity log={turn.activity} phase="running" />}
      {turn.status === 'answered' && (
        <>
          <Answer reply={turn.reply} proposal={proposal} />
          <AskActivity log={turn.activity} phase="done" />
        </>
      )}
      {turn.status === 'failed' && (
        <div className={styles.failed}>
          <AskActivity log={turn.activity} phase="failed" />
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

function ConversationHeader({ summary, questions }: { summary: ConversationSummary; questions: number }) {
  const { t, fmt } = useI18n()
  const count = questions === 1 ? t('1 question') : t('{0} questions', questions)
  return (
    <header className={layout.header}>
      <h1 className={layout.title}>{summary.title}</h1>
      <p className={layout.meta}>{`${t('Updated {0} at {1}', fmt.date(summary.updatedAt), fmt.time(summary.updatedAt))} · ${count}`}</p>
    </header>
  )
}

function ReopenBar({ onShow, onNew }: { onShow: () => void; onNew: () => void }) {
  const { t } = useI18n()
  return (
    <div className={layout.reopen}>
      <Button kind="out" size="sm" aria-expanded={false} onClick={onShow}>
        <Icon name="panel" size={18} strokeWidth={1.5} />
        {t('Conversations')}
      </Button>
      <button type="button" className={cx(layout.iconButton, 'quiet')} aria-label={t('New conversation')} title={t('New conversation')} onClick={onNew}>
        <Icon name="edit" size={18} strokeWidth={1.5} />
      </button>
    </div>
  )
}

export function LiveAsk({ title, placeholder, suggestions, proposal }: LiveAskProps) {
  const { t } = useI18n()
  const { state } = useLocation()
  const conversations = useConversations()
  const { turns, conversationId, openFailed, opening, ask, retry, startNew, open } = useAskAssistant(conversations.reload)
  const started = useRef(false)
  const busy = turns.some((turn) => turn.status === 'asking')
  const next = nextQuestions(turns.map((turn) => ({ question: turn.question, followUps: turn.status === 'answered' ? turn.reply.followUps : [] })), suggestions)
  useFollowBottom(turns, turns.length)
  const panel = useHistoryPanel()
  const active = conversations.data?.find((item) => item.id === conversationId) ?? null
  const closeOverlay = () => {
    if (panel.overlay) panel.hide()
  }

  useEffect(() => {
    const question = questionFrom(state)
    if (question === '' || started.current) return
    started.current = true
    void ask(question)
  })

  return (
    <div className={layout.layout}>
      {panel.open && (
        <ConversationHistory
          conversations={conversations}
          activeId={conversationId}
          openFailed={openFailed}
          overlay={panel.overlay}
          onOpen={(id) => {
            closeOverlay()
            void open(id)
          }}
          onNew={() => {
            closeOverlay()
            startNew()
          }}
          onHide={panel.hide}
        />
      )}
      <section className={layout.chat}>
        {!panel.open && <ReopenBar onShow={panel.show} onNew={startNew} />}
        <div className={layout.column}>
          {active ? <ConversationHeader summary={active} questions={turns.length} /> : <PageHeader title={title} />}
          <div className={styles.conversation}>
            {turns.map((turn) => (
              <Turn key={turn.id} turn={turn} proposal={proposal} onRetry={() => void retry(turn)} />
            ))}
            {!busy && next.length > 0 && (
              <div>
                <div className={styles.tryLabel}>{t('Try')}</div>
                <div role="group" aria-label={t('Suggested questions')} className={styles.chips}>
                  {next.map((question) => (
                    <Button key={question} kind="pill" onClick={() => void ask(question)}>
                      {question}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Composer placeholder={placeholder} disabled={busy || opening} onSubmit={(text) => void ask(text)} />
        </div>
      </section>
    </div>
  )
}
