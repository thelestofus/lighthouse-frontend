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
import { useTrainingApprovals } from '../../hooks/useTrainingApprovals'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import { LiveAssistantPage } from '../assistant/LiveAssistantPage'
import type { TrainingApprovals } from '../../services/types/training-admin'

function countBy<T>(rows: readonly T[], key: (row: T) => string): [string, number][] {
  const counts = new Map<string, number>()
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

function Content({ data }: { data: TrainingApprovals }) {
  const { t, fmt } = useI18n()
  const reference = fmt.date(data.referenceDate)
  const scope = t('Answering as Training · reference date {0}', reference)
  const trace = [t('Training requests and their approval steps on {0}', reference)]
  const units = countBy(data.rows, (row) => row.businessUnit).slice(0, 5)
  const topics: AskTopic[] = [
    {
      key: 'waiting',
      question: t('How many requests wait for Training?'),
      answer: (
        <AIAnswer
          paragraphs={[t('{0} requests wait for Training since {1}. The {2} paid ones then go to Finance.', data.waitingCount, data.oldestWaitingSince ? fmt.date(data.oldestWaitingSince) : '—', data.waitingPaidCount)]}
          blocks={
            <div>
              <ButtonLink to={paths.training.approvals} kind="out">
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
      key: 'units',
      question: t('Which business units send the most requests?'),
      answer: (
        <AIAnswer
          paragraphs={[t('The {0} business units with the most requests, all statuses together, out of {1} requests.', units.length, data.rows.length)]}
          blocks={<Lines items={units.map(([unit, count]) => ({ label: unit, value: t('{0} requests', count) }))} />}
          trace={trace}
          scope={scope}
        />
      ),
    },
  ]
  return (
    <AskConversation
      title={t('Ask about training requests')}
      placeholder={t('Ask about training requests')}
      topics={topics}
      fallback={<AIAnswer paragraphs={[t('I answer from the training requests and their approval steps only. Try one of the suggested questions.')]} scope={scope} />}
    />
  )
}

function FixtureAssistant() {
  const { t } = useI18n()
  const resource = useTrainingApprovals()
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
  return (
    <LiveAssistantPage
      title={t('Ask about training requests')}
      placeholder={t('Ask about training requests')}
      suggestions={[t('How many requests wait for Training?'), t('Which business units send the most requests?')]}
      presentations={[
        { label: t('Quarterly compliance'), question: t('Create an executive presentation on compliance for the last completed quarter.') },
        { label: t('CACIB managers'), question: t('Prepare five slides for the CACIB managers.') },
        { label: t('Certifications in 60 days'), question: t('Prepare slides on certifications expiring in the next 60 days and the associated risks.') },
        { label: t('30-day plan'), question: t('Create a presentation comparing all business units and propose a 30-day action plan.') },
      ]}
    />
  )
}
