import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { useAskAssistant } from '../../hooks/useAskAssistant'
import { useFollowBottom } from '../../hooks/useFollowBottom'
import { useConversations } from '../../hooks/useConversations'
import { useHistoryPanel } from '../../hooks/useHistoryPanel'
import { useI18n } from '../../i18n/useI18n'
import type { ConversationSummary } from '../../services/types/assistant-conversations'
import { cx } from '../../lib/cx'
import { nextQuestions } from '../../lib/nextQuestions'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { PageHeader } from '../Layout/PageHeader'
import { Turn } from './AskTurn'
import type { Proposal } from './AskTurn'
import { Composer } from './Composer'
import { ConversationHistory } from './ConversationHistory'
import { useVoiceAssistant } from '../Voice/useVoiceAssistant'
import { useAssistantSession } from './assistantSession'
import styles from './AskConversation.module.css'
import layout from './LiveAsk.module.css'

export interface LiveAskProps {
  title: string
  placeholder: string
  suggestions: readonly string[]
  presentations?: readonly { label: string; question: string }[]
  proposal?: Proposal
}

function questionFrom(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('question' in state)) return ''
  return typeof state.question === 'string' ? state.question : ''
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

export function LiveAsk({ title, placeholder, suggestions, presentations, proposal }: LiveAskProps) {
  const { t } = useI18n()
  const { state } = useLocation()
  const conversations = useConversations()
  const local = useAskAssistant(conversations.reload)
  const shared = useAssistantSession()
  const { turns, conversationId, openFailed, opening, ask, retry, startNew, open, cancel, cancelFailed } = shared ?? local
  useVoiceAssistant(shared ? null : local)
  const onSharedAnswer = shared?.onAnswered
  const reloadConversations = conversations.reload
  useEffect(() => onSharedAnswer?.(reloadConversations), [onSharedAnswer, reloadConversations])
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
    let active = true
    queueMicrotask(() => {
      if (!active) return
      started.current = true
      void ask(question, state.spoken === true)
    })
    return () => { active = false }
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
              <Turn key={turn.id} turn={turn} conversationId={conversationId} proposal={proposal} onRetry={() => void retry(turn)} />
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
            {!opening && turns.length === 0 && presentations && (
              <div>
                <div className={styles.tryLabel}>{t('Create a presentation')}</div>
                <div role="group" aria-label={t('Create a presentation')} className={styles.chips}>
                  {presentations.map(({ label, question }) => (
                    <Button key={label} kind="out" size="sm" title={question} onClick={() => void ask(question)}>
                      <Icon name="board" />{label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Composer placeholder={placeholder} disabled={opening} cancelFailed={cancelFailed} onCancel={busy ? cancel : undefined} onSubmit={(text) => void ask(text)} />
        </div>
      </section>
    </div>
  )
}
