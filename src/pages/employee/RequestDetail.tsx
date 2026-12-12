import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { Button } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Attachment } from '../../components/Files/Attachment'
import { History } from '../../components/Flow/History'
import { Facts, SideCard, TwoColumns } from '../../components/Layout/Blocks'
import type { FactItem } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { RequestSubject } from '../../components/Request/RequestSubject'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { useRequestDetail } from '../../hooks/useRequestDetail'
import { useI18n } from '../../i18n/useI18n'
import { subjectText } from '../../lib/requestSubject'
import type { AttachmentPreset, HistoryEvent, RequestDetail as RequestDetailData } from '../../services/types/employee-records'
import { RequestSteps } from './RequestSteps'
import { AttachmentModal, CancelModal, ViewAttachmentModal } from './RequestDetailModals'
import type { UploadStep } from './RequestDetailModals'
import styles from './RequestDetail.module.css'

type ModalKey = 'cancel' | 'attach' | 'view'

interface ViewState {
  cancelled: boolean
  upload: UploadStep
}

function historyItems(events: readonly HistoryEvent[], t: (key: string, ...values: string[]) => string, date: (iso: string) => string) {
  return events.map((event) => ({
    when: event.date ? date(event.date) : t('date missing'),
    who: t(event.actor),
    what: t(event.what, ...(event.whatValue ? [event.whatValue] : [])),
    state: event.state,
  }))
}

function WhereItIs({ detail, cancelled }: { detail: RequestDetailData; cancelled: boolean }) {
  const { t, fmt } = useI18n()
  return (
    <Section title={t('Where it is')}>
      {cancelled ? (
        <div className={styles.cancelled}>{t('You cancelled this request on {0}. It no longer waits for any step.', fmt.date(detail.referenceDate))}</div>
      ) : (
        <RequestSteps steps={detail.request.steps} />
      )}
    </Section>
  )
}

function Attachments({ preset: attachmentPreset, uploaded, add, view }: { preset: AttachmentPreset; uploaded: boolean; add: () => void; view: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Section title={t('Attachments')}>
      {uploaded ? (
        <Attachment
          name={attachmentPreset.fileName}
          meta={t('PDF · added {0}', fmt.date(attachmentPreset.addedOn))}
          onView={view}
        />
      ) : (
        <EmptyState
          title={t('No attachment')}
          text={t('Add a quote, a programme or an email that supports this request.')}
          action={
            <Button kind="out" onClick={add}>
              {t('Add attachment')}
            </Button>
          }
        />
      )}
    </Section>
  )
}

function SideCards({ detail }: { detail: RequestDetailData }) {
  const { t, fmt } = useI18n()
  const { request } = detail
  const details: FactItem[] = [
    { label: t('Request'), value: request.id },
    request.certification
      ? { label: t('Certification'), value: <RequestSubject title={request.course} certification={request.certification} certificationPath={paths.employee.certification} /> }
      : { label: t('Course'), value: request.courseId },
    { label: t('Cost'), value: `${fmt.integer(request.costEur)} EUR` },
    { label: t('Catalogue price'), value: `${fmt.integer(detail.catalogueCostEur)} EUR` },
    { label: t('Sent'), value: fmt.date(request.sentOn) },
    ...(request.costCentre === undefined ? [] : [{ label: t('Cost centre'), value: request.costCentre ?? t('missing') }]),
    { label: t('Finance step'), value: request.steps.some((step) => step.role === 'Finance' && step.status === 'skip') ? t('Not needed') : t('Finance') },
  ]
  return (
    <>
      <SideCard title={t('Details')}>
        <Facts items={details} />
      </SideCard>
      <SideCard title={t('Who decides')}>
        <Facts
          items={[
            { label: t('Manager'), value: request.manager },
            ...(detail.trainingOwner === null ? [] : [{ label: t('Training'), value: detail.trainingOwner }]),
          ]}
        />
      </SideCard>
    </>
  )
}

function Main({ detail, view, add, show }: { detail: RequestDetailData; view: ViewState; add: () => void; show: () => void }) {
  const { t, fmt } = useI18n()
  const events = view.cancelled && detail.cancellation ? detail.cancellation.history : detail.history
  return (
    <>
      <WhereItIs detail={detail} cancelled={view.cancelled} />
      <Section title={t('Justification')} note={t('Written by {0} when sending the request', detail.employee)}>
        <blockquote className={styles.quote}>{t(detail.justification)}</blockquote>
      </Section>
      {detail.attachmentPreset && <Attachments preset={detail.attachmentPreset} uploaded={view.upload === 'done'} add={add} view={show} />}
      <Section title={t('History')}>
        <History items={historyItems(events, t, fmt.date)} />
      </Section>
    </>
  )
}

function Content({ detail, view, open }: { detail: RequestDetailData; view: ViewState; open: (modal: ModalKey) => void }) {
  const { t, fmt } = useI18n()
  const { request } = detail
  const actions =
    view.cancelled || !detail.cancellation ? undefined : (
      <>
        <Button kind="out" onClick={() => open('attach')}>
          {t('Add attachment')}
        </Button>
        <Button kind="danger" onClick={() => open('cancel')}>
          {t('Cancel request')}
        </Button>
      </>
    )
  return (
    <>
      <BackLink to={paths.employee.requests}>{t('Requests')}</BackLink>
      <PageHeader
        title={subjectText(request.course, request.certification, t)}
        subtitle={t('{0} · sent {1} to {2}', request.id, fmt.date(request.sentOn), request.manager)}
        status={view.cancelled && detail.cancellation ? detail.cancellation.state : request.state}
        statusLabel={t(view.cancelled && detail.cancellation ? detail.cancellation.label : request.statusLabel)}
        actions={actions}
      />
      <TwoColumns main={<Main detail={detail} view={view} add={() => open('attach')} show={() => open('view')} />} side={<SideCards detail={detail} />} />
    </>
  )
}

function NotFound() {
  const { t } = useI18n()
  return <EmptyState title={t('Request not found')} text={t('None of your requests has this ID.')} />
}

export default function RequestDetail() {
  const { t } = useI18n()
  const { requestId = '' } = useParams()
  const resource = useRequestDetail(requestId)
  const [modal, setModal] = useState<ModalKey | null>(null)
  const [view, setView] = useState<ViewState>({ cancelled: false, upload: 'pick' })
  const detail = resource.data
  const close = () => setModal(null)

  return (
    <Page title={t('Lighthouse · Request {0}', requestId)} width="wide">
      <AsyncContent resource={resource} skeleton={<DetailPageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />} isEmpty={(data) => data === null} empty={<NotFound />}>
        {(data) => data && <Content detail={data} view={view} open={setModal} />}
      </AsyncContent>
      {detail && detail.attachmentPreset && (
        <>
          <CancelModal detail={detail} open={modal === 'cancel'} cancelled={view.cancelled} onClose={close} onConfirm={() => setView({ ...view, cancelled: true })} />
          <AttachmentModal
            detail={detail}
            preset={detail.attachmentPreset}
            open={modal === 'attach'}
            step={view.upload}
            onClose={close}
            onChoose={() => setView({ ...view, upload: 'file' })}
            onRemove={() => setView({ ...view, upload: 'pick' })}
            onUpload={() => setView({ ...view, upload: 'done' })}
          />
          <ViewAttachmentModal detail={detail} preset={detail.attachmentPreset} open={modal === 'view'} onClose={close} />
        </>
      )}
    </Page>
  )
}
