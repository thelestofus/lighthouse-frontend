import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Card } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useRequests } from '../../hooks/useRequests'
import { useI18n } from '../../i18n/useI18n'
import type { EmployeeRequest, RequestsData } from '../../services/types/employee-records'
import { NewRequestModal } from './NewRequestModal'
import { RequestSteps } from './RequestSteps'
import { RequestsTable } from './RequestsTable'
import styles from './Requests.module.css'

function InProgress({ request }: { request: EmployeeRequest }) {
  const { t, fmt } = useI18n()
  const cost = `${fmt.integer(request.costEur)} EUR`
  const missing = t('{0} EUR · Cost centre missing', fmt.integer(request.costEur))
  const meta = request.costCentre === undefined ? cost : request.costCentre ? `${cost} · ${request.costCentre}` : missing
  return (
    <Card>
      <div className={styles.cardTop}>
        <div className={styles.cardMain}>
          <div className={styles.cardKicker}>{t('In progress · {0} · sent {1}', request.id, fmt.date(request.sentOn))}</div>
          <div className={styles.cardTitle}>
            <RequestSubject title={request.course} certification={request.certification} />
          </div>
          <div className={styles.cardMeta}>{meta}</div>
        </div>
        <div className={styles.cardSide}>
          <StateBadge state={request.state} label={t(request.statusLabel)} />
          <ButtonLink kind="out" size="sm" to={paths.employee.request(request.id)}>
            {t('See the request')}
          </ButtonLink>
        </div>
      </div>
      <div className={styles.cardSteps}>
        <RequestSteps steps={request.steps} />
      </div>
    </Card>
  )
}

function summaryOf(requests: readonly EmployeeRequest[], t: (key: string, ...values: (string | number)[]) => string, date: (iso: string) => string): string | undefined {
  const [first] = requests
  if (!first) return undefined
  if (requests.length === 1 && first.currentStep === 'Training' && first.managerDecidedOn) {
    return t('1 request, waiting for Training. {0} approved it on {1}.', first.manager, date(first.managerDecidedOn))
  }
  return t('Requests: {0} in total, {1} in progress.', requests.length, requests.filter((request) => request.state === 'Pending').length)
}

function Content({ data, onNew }: { data: RequestsData; onNew: () => void }) {
  const { t, fmt } = useI18n()
  const pending = data.requests.find((request) => request.state === 'Pending')
  const summary = summaryOf(data.requests, t, fmt.date)
  return (
    <>
      <PageHeader
        title={t('Requests')}
        subtitle={summary}
        actions={
          <Button onClick={onNew}>
            {t('New request')}
          </Button>
        }
      />
      {pending && (
        <Section title={t('In progress')}>
          <InProgress request={pending} />
        </Section>
      )}
      <Section title={t('All your requests')}>
        <RequestsTable requests={data.requests} />
      </Section>
    </>
  )
}

export default function Requests() {
  const { t } = useI18n()
  const resource = useRequests()
  const [open, setOpen] = useState(false)
  const manager = resource.data?.requests[0]?.manager ?? ''

  return (
    <Page title={t('Lighthouse · Requests')} width="wide">
      <AsyncContent resource={resource} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <Content data={data} onNew={() => setOpen(true)} />}
      </AsyncContent>
      {resource.data && <NewRequestModal data={resource.data.newRequest} manager={manager} open={open} onClose={() => setOpen(false)} onReload={resource.reload} />}
    </Page>
  )
}
