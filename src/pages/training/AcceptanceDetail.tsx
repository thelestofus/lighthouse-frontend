import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { ButtonLink } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Facts, Stack, TwoColumns, SideCard } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { DetailPageSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Toast } from '../../components/Toast/Toast'
import { useAcceptanceDetail } from '../../hooks/useAcceptanceDetail'
import { useI18n } from '../../i18n/useI18n'
import type { AcceptanceDetail as AcceptanceDetailView } from '../../services/types/training-ops'
import { AcceptanceMain } from './acceptance/AcceptanceDetailBody'
import { CsvPreviewModal } from './acceptance/CsvPreviewModal'
import styles from './acceptance/AcceptanceDetail.module.css'

const TOAST_MS = 2500

function CaseSide({ view }: { view: AcceptanceDetailView }) {
  const { t, fmt } = useI18n()
  const { summary, detail } = view
  const roles = summary.roles.length === 4 ? t('All roles') : summary.roles.map((role) => t(role)).join(', ')
  const items = [
    { label: t('Case'), value: summary.id },
    ...(summary.area ? [{ label: t('Area'), value: t(summary.area) }] : []),
    { label: t('Role used'), value: roles },
    { label: t('Result'), value: <StateBadge state={summary.result} /> },
  ]
  if (!detail && summary.observed) items.push({ label: t('Observed outcome'), value: summary.observed })
  if (!detail && summary.evidence) items.push({ label: t('Evidence'), value: summary.evidence })
  if (detail) {
    items.push({ label: t('Last run'), value: t('{0}, test copy', fmt.date(detail.lastRun)) }, { label: t('Reference date'), value: fmt.date(detail.referenceDate) })
  }
  return (
    <>
      <SideCard title={t('Details')}>
        <Facts items={items} />
      </SideCard>
      <SideCard title={t('Related')}>
        <div className={styles.stackSmall}>
          <ButtonLink to={paths.training.sync} kind="out" size="sm">
            {t('IFCAM sync')}
          </ButtonLink>
          <ButtonLink to={paths.training.audit} kind="out" size="sm">
            {t('Audit trail')}
          </ButtonLink>
        </div>
      </SideCard>
    </>
  )
}

function CaseContent({ view }: { view: AcceptanceDetailView }) {
  const { t } = useI18n()
  const [preview, setPreview] = useState<'report' | 'changes' | null>(null)
  const [toast, setToast] = useState(false)
  const { summary, detail } = view
  const roles = summary.roles.length === 4 ? t('All roles') : summary.roles.map((role) => t(role)).join(', ')
  return (
    <>
      <Stack gap={36}>
        <BackLink to={paths.training.acceptance}>{t('Acceptance')}</BackLink>
        <PageHeader
          status={summary.result}
          title={summary.area ? t(summary.area) : summary.id}
          subtitle={t('{0} · Mandatory acceptance test · role used: {1}', summary.id, roles)}
          actions={
            <ButtonLink to={paths.training.sync}>{t('Open IFCAM sync')}</ButtonLink>
          }
        />
        <TwoColumns
          main={
            detail ? (
              <AcceptanceMain detail={detail} onView={setPreview} onDownload={() => setToast(true)} />
            ) : (
              <EmptyState title={t('No detail recorded for this case')} text={t('Only the result and the observed outcome are available for this case.')} />
            )
          }
          side={<CaseSide view={view} />}
        />
      </Stack>
      {detail && (
        <>
          <CsvPreviewModal preview={detail.previews.report} open={preview === 'report'} width={680} onClose={() => setPreview(null)} onDownload={() => setToast(true)} />
          <CsvPreviewModal preview={detail.previews.changes} open={preview === 'changes'} width={720} onClose={() => setPreview(null)} onDownload={() => setToast(true)} />
        </>
      )}
      <Toast open={toast} onClose={() => setToast(false)} autoHideMs={TOAST_MS}>
        {t('Download started.')}
      </Toast>
    </>
  )
}

export default function AcceptanceDetail() {
  const { t } = useI18n()
  const { caseId = '' } = useParams()
  const detail = useAcceptanceDetail(caseId)
  return (
    <Page title={t('Lighthouse · Acceptance case {0}', caseId)} width="wide">
      <AsyncContent
        resource={detail}
        skeleton={<DetailPageSkeleton />}
        error={(retry) => <ErrorState onRetry={retry} />}
        isEmpty={(view) => view === null}
        empty={<EmptyState title={t('Acceptance case not found')} text={t('No acceptance case has this ID.')} />}
      >
        {(view) => (view ? <CaseContent view={view} /> : null)}
      </AsyncContent>
    </Page>
  )
}
