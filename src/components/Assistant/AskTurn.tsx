import type { ReactNode } from 'react'
import type { AskProblem, AskTurn } from '../../hooks/useAskAssistant'
import { useI18n } from '../../i18n/useI18n'
import { assistantReport } from '../../app/paths'
import { answerBlocks, tableRequestIds } from '../../lib/answerMarkdown'
import type { AskReply } from '../../services/types/ask'
import { useSession } from '../../session/useSession'
import { Button, ButtonLink } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { Presentation } from '../Presentation/Presentation'
import { AIAnswer } from './AIAnswer'
import assistantStyles from './Assistant.module.css'
import { AnswerFeedback } from './AnswerFeedback'
import { AnswerContent } from './AnswerContent'
import answerStyles from './AnswerContent.module.css'
import { AskActivity } from './AskActivity'
import { IfcamResult } from './IfcamResult'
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
      {reply.ifcamSync && <IfcamResult report={reply.ifcamSync} />}
      <OtherDecisions reply={reply} />
    </>
  )
}

function reportWorthy(reply: AskReply): boolean {
  return !!reply.ifcamSync || reply.charts.length > 0 || answerBlocks(reply.paragraphs).some((block) => block.kind === 'table')
}

function ReportLink({ reply, report }: { reply: AskReply; report: string | null }) {
  const { t } = useI18n()
  if (report === null || !reportWorthy(reply)) return null
  return (
    <div>
      <ButtonLink to={report} kind="out" size="sm">
        <Icon name="doc" />
        {t('Open as report')}
      </ButtonLink>
    </div>
  )
}

function Answer({ question, reply, proposal, report, feedback }: { question: string; reply: AskReply; proposal?: Proposal; report: string | null; feedback?: ReactNode }) {
  const { t, fmt } = useI18n()
  const trace = reply.evidence.map((item) => (item.sources.length > 0 ? t('{0} · {1} records', item.label, item.sources.length) : item.label))
  const scope = reply.dataAsOf ? t('Data as of {0}', fmt.date(reply.dataAsOf)) : t('Data date not available')
  const blocks = (
    <>
      <Blocks reply={reply} proposal={proposal} />
      <div className={styles.chips}>
        <ReportLink reply={reply} report={report} />
        {(reportWorthy(reply) || reply.evidence.length > 0 || reply.paragraphs.length > 1) && <Presentation question={question} reply={reply} />}
      </div>
    </>
  )
  return <AIAnswer paragraphs={[]} body={<AnswerContent lines={reply.paragraphs} decisions={reply.decisions} charts={reply.charts} />} blocks={blocks} trace={trace} scope={scope} feedback={feedback} />
}

function useReportPath(conversationId: string | null, turnId: string | undefined): string | null {
  const { current } = useSession()
  const role = current?.role
  if (!role || role === 'Admin' || conversationId === null || !turnId) return null
  return assistantReport(role, conversationId, turnId)
}

export interface TurnProps {
  turn: AskTurn
  conversationId: string | null
  proposal?: Proposal
  onRetry: () => void
}

export function Turn({ turn, conversationId, proposal, onRetry }: TurnProps) {
  const { t } = useI18n()
  const report = useReportPath(conversationId, turn.status === 'answered' ? turn.turnId : undefined)
  const syncAttempt = turn.activity.steps.find((step) => step.activity === 'run_ifcam_sync' && step.outcome !== 'rejected')
  return (
    <div className={styles.turn}>
      <div className={styles.bubble}>{turn.question}</div>
      {turn.status === 'asking' && <AskActivity log={turn.activity} phase={turn.draft ? 'writing' : 'running'} />}
      {turn.status === 'asking' && turn.draft && (
        <div className={assistantStyles.answer} aria-busy="true">
          <AnswerContent lines={turn.draft.paragraphs} charts={turn.draft.charts} />
        </div>
      )}
      {turn.status === 'answered' && (
        <>
          <AskActivity log={turn.activity} phase="done" />
          <Answer question={turn.question} reply={turn.reply} proposal={proposal} report={report} feedback={turn.turnId && !turn.stored ? <AnswerFeedback turnId={turn.turnId} /> : undefined} />
        </>
      )}
      {turn.status === 'failed' && (
        <div className={styles.failed}>
          <AskActivity log={turn.activity} phase="failed" />
          {syncAttempt ? (
            <p role="alert" className={styles.problem}>
              {syncAttempt.outcome === 'success' ? t('IFCAM sync completed') : t('IFCAM sync unconfirmed')}
              {' · '}{t('Check IFCAM history before starting another run.')}
            </p>
          ) : (
            <>
              <ProblemText problem={turn.problem} />
              <div>
                <Button kind="out" onClick={onRetry}>
                  {t('Try again')}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
