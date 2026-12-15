import { useParams } from 'react-router'
import { ASSISTANT } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AnswerContent } from '../../components/Assistant/AnswerContent'
import { IfcamResult } from '../../components/Assistant/IfcamResult'
import { BackLink } from '../../components/BackLink/BackLink'
import { ButtonLink } from '../../components/Button/Button'
import { PrintButton } from '../../components/Button/PrintButton'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Presentation } from '../../components/Presentation/Presentation'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useAnswerReport } from '../../hooks/useAnswerReport'
import { useI18n } from '../../i18n/useI18n'
import type { ConversationReport } from '../../services/types/assistant-conversations'
import { useSession } from '../../session/useSession'
import styles from './AnswerReport.module.css'

function ReportSkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

function useAssistantPath(): string {
  const { current } = useSession()
  const role = current?.role
  return role && role !== 'Admin' ? ASSISTANT[role] : '/'
}

function NotFound() {
  const { t } = useI18n()
  const back = useAssistantPath()
  return <EmptyState title={t('This answer was not found')} text={t('It may belong to another account or to a conversation that no longer exists.')} action={<ButtonLink to={back} kind="out">{t('Back to the assistant')}</ButtonLink>} />
}

function ReportBody({ report }: { report: ConversationReport }) {
  const { t, fmt } = useI18n()
  const back = useAssistantPath()
  const { turn } = report
  const dataDate = turn.reply.dataAsOf ? t('Data as of {0}', fmt.date(turn.reply.dataAsOf)) : t('Data date not available')
  return (
    <article className={styles.report}>
      <div className={styles.screenOnly}>
        <BackLink to={back}>{t('Back to the assistant')}</BackLink>
      </div>
      <PageHeader title={report.title} subtitle={turn.question === report.title ? undefined : turn.question} actions={<div className={styles.screenOnly}><Presentation reply={turn.reply} question={turn.question} /> <PrintButton /></div>} />
      <p className={styles.meta}>
        {dataDate} · {t('Asked on {0}', fmt.date(turn.askedAt))}
      </p>
      <div className={styles.content}>
        <AnswerContent lines={turn.reply.paragraphs} charts={turn.reply.charts} />
        {turn.reply.ifcamSync && <IfcamResult report={turn.reply.ifcamSync} />}
      </div>
    </article>
  )
}

export default function AnswerReport() {
  const { t } = useI18n()
  const { conversationId = '', turnId = '' } = useParams()
  const resource = useAnswerReport(conversationId, turnId)
  return (
    <Page title={t('Lighthouse · Report')} width="wide">
      <AsyncContent resource={resource} skeleton={<ReportSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(report) => report === null} empty={<NotFound />}>
        {(report) => report && <ReportBody report={report} />}
      </AsyncContent>
    </Page>
  )
}
