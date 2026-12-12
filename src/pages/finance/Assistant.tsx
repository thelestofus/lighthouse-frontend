import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AIAnswer } from '../../components/Assistant/AIAnswer'
import { AskConversation } from '../../components/Assistant/AskConversation'
import type { AskTopic } from '../../components/Assistant/AskConversation'
import { ButtonLink } from '../../components/Button/Button'
import { Lines } from '../../components/Layout/Blocks'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { useFinanceApprovals } from '../../hooks/useFinanceApprovals'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import { LiveAssistantPage } from '../assistant/LiveAssistantPage'
import type { FinanceApprovals } from '../../services/types/finance'

const shown = (count: number | null): string | number => count ?? '—'

function approvedByUnit(data: FinanceApprovals): [string, number][] {
  const sums = new Map<string, number>()
  for (const row of data.rows) if (row.decision === 'Approved') sums.set(row.businessUnit, (sums.get(row.businessUnit) ?? 0) + row.cost.amount)
  return [...sums.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5)
}

function Content({ data }: { data: FinanceApprovals }) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(data.referenceDate)
  const scope = t('Answering as Finance · reference date {0}', reference)
  const trace = [t('Paid requests and their approval steps on {0}', reference)]
  const currency = data.decidedTotal.currency
  const topics: AskTopic[] = [
    {
      key: 'inbox',
      question: t('What is waiting for Finance?'),
      answer: (
        <AIAnswer
          paragraphs={[t('{0} requests wait for Finance. {1} paid requests are still with Training and {2} with managers.', shown(data.inbox.waitingForFinance), shown(data.inbox.paidWithTraining), shown(data.inbox.paidWithManagers))]}
          blocks={
            <div>
              <ButtonLink to={paths.finance.approvals} kind="out">
                {t('Open approvals')}
              </ButtonLink>
            </div>
          }
          trace={trace}
          scope={scope}
        />
      ),
    },
    {
      key: 'approved',
      question: t('How much has Finance approved?'),
      answer: (
        <AIAnswer
          paragraphs={[t('{0} of {1} decided requests were approved, {2} in total.', data.decidedApproved, data.rows.length, fmt.money(data.decidedTotal.amount, currency))]}
          blocks={<Lines items={approvedByUnit(data).map(([unit, amount]) => ({ label: unit, value: fmt.money(amount, currency) }))} />}
          trace={trace}
          scope={scope}
        />
      ),
    },
  ]
  return (
    <AskConversation
      title={t('Ask about paid requests')}
      placeholder={t('Ask about paid requests')}
      topics={topics}
      fallback={<AIAnswer paragraphs={[t('I answer from the paid requests and their approval steps only. Try one of the suggested questions.')]} scope={scope} />}
    />
  )
}

function FixtureAssistant() {
  const { t } = useI18n()
  const resource = useFinanceApprovals()
  return (
    <Page title={t('Lighthouse · Assistant')}>
      <AsyncContent resource={resource} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <Content data={data} />}
      </AsyncContent>
    </Page>
  )
}

export default function Assistant() {
  const { t } = useI18n()
  if (dataSource() !== 'api') return <FixtureAssistant />
  return <LiveAssistantPage title={t('Ask about paid requests')} placeholder={t('Ask about paid requests')} suggestions={[t('What is waiting for Finance?'), t('How much has Finance approved?')]} />
}
