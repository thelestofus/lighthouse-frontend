import type { ReactNode } from 'react'
import type { AskProblem, AskTurn } from '../../hooks/useAskAssistant'
import { useI18n } from '../../i18n/useI18n'
import { tableRequestIds } from '../../lib/answerMarkdown'
import type { AskReply } from '../../services/types/ask'
import { Button } from '../Button/Button'
import { AIAnswer } from './AIAnswer'
import { AnswerFeedback } from './AnswerFeedback'
import { AnswerContent } from './AnswerContent'
import answerStyles from './AnswerContent.module.css'
import { AskActivity } from './AskActivity'
import { RequestDecisions } from './RequestDecisions'
import styles from './AskConversation.module.css'

export type Proposal = (reply: AskReply) => ReactNode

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

function Blocks({ reply, proposal }: { reply: AskReply; proposal?: Proposal }) {
  return (
    <>
      {proposal?.(reply)}
      <OtherDecisions reply={reply} />
    </>
  )
}

function Answer({ reply, proposal }: { reply: AskReply; proposal?: Proposal }) {
  const { t, fmt } = useI18n()
  const trace = reply.evidence.map((item) => (item.sources.length > 0 ? t('{0} · {1} records', item.label, item.sources.length) : item.label))
  const scope = reply.dataAsOf ? t('Data as of {0}', fmt.date(reply.dataAsOf)) : t('Data date not available')
  return <AIAnswer paragraphs={[]} body={<AnswerContent lines={reply.paragraphs} decisions={reply.decisions} />} blocks={<Blocks reply={reply} proposal={proposal} />} trace={trace} scope={scope} />
}

export function Turn({ turn, proposal, onRetry }: { turn: AskTurn; proposal?: Proposal; onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.turn}>
      <div className={styles.bubble}>{turn.question}</div>
      {turn.status === 'asking' && <AskActivity log={turn.activity} phase="running" />}
      {turn.status === 'answered' && (
        <>
          <Answer reply={turn.reply} proposal={proposal} />
          {turn.turnId && <AnswerFeedback turnId={turn.turnId} />}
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
