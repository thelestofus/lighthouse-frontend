import { useState } from 'react'
import { useParams } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { BackLink } from '../../components/BackLink/BackLink'
import { CellLink } from '../../components/DataTable'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Facts, Lines, SideCard, Stack, TwoColumns } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { DetailSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useTrainingPerson } from '../../hooks/useTrainingPerson'
import { useI18n } from '../../i18n/useI18n'
import { employeeType } from '../../lib/unitPeople'
import type { TrainingCompliance, TrainingPersonView } from '../../services/types/people'
import { CompliancePanels, PersonHeadline } from '../manager/PersonCompliancePanels'
import type { CompliancePanel } from '../manager/PersonCompliancePanels'
import { ObligationsTable, RecoveryPlan } from '../manager/PersonSections'

function Obligations({ name, detail, onPanel }: { name: string; detail: TrainingCompliance; onPanel: (panel: CompliancePanel, pick?: string) => void }) {
  const { t } = useI18n()
  const { headline, obligations, recoveryPlan } = detail
  const counts = (state: string) => obligations.filter((item) => item.state === state).length
  return (
    <>
      {recoveryPlan.length > 0 && (
        <Section title={t('Overdue trainings, shortest first')}>
          <RecoveryPlan steps={recoveryPlan} hours={headline.shortestThreeHours} ranked={headline.shortestThree} onOpenHours={() => onPanel('plan')} coursePath={paths.training.course} />
        </Section>
      )}
      <Section
        title={t('Mandatory trainings')}
        note={t('{0} mandatory trainings: {1} completed, {2} overdue, {3} At Risk, {4} Compliant', obligations.length, counts('Completed'), counts('Non-Compliant'), counts('At Risk'), counts('Compliant'))}
      >
        {obligations.length === 0 ? (
          <EmptyState title={t('Mandatory trainings')} text={t('{0} has no mandatory trainings.', name)} />
        ) : (
          <ObligationsTable rows={obligations} name={name} onOpen={(id) => onPanel('obl', id)} />
        )}
      </Section>
    </>
  )
}

function Details({ view, unitPath }: { view: TrainingPersonView; unitPath: string }) {
  const { t, fmt } = useI18n()
  const { person, detail } = view
  const missing = t('missing')
  return (
    <>
      <SideCard title={t('Details')}>
        <Facts
          items={[
            { label: t('Business unit'), value: <CellLink to={unitPath}>{t(person.businessUnit)}</CellLink> },
            { label: t('Employee type'), value: t(employeeType(person.category) ?? 'missing') },
            { label: t('Job title'), value: person.jobTitle ?? missing },
            { label: t('Team'), value: detail?.profile.team ?? missing },
            { label: t('Entry date'), value: detail?.profile.entryDate ? fmt.date(detail.profile.entryDate) : missing },
            { label: t('Manager'), value: detail?.profile.manager ?? missing },
          ]}
        />
      </SideCard>
      {!detail && (
        <SideCard title={t('Obligations')}>
          <Lines
            items={[
              { label: t('Obligations'), value: fmt.integer(person.obligations) },
              { label: t('Overdue'), value: fmt.integer(person.nonCompliant) },
              { label: t('At Risk'), value: fmt.integer(person.atRisk) },
              { label: t('Compliant'), value: fmt.integer(person.compliant) },
            ]}
          />
        </SideCard>
      )}
    </>
  )
}

function Content({ unitId, view }: { unitId: string | undefined; view: TrainingPersonView }) {
  const { t } = useI18n()
  const { person, detail } = view
  const [panel, setPanel] = useState<CompliancePanel | null>(null)
  const [pick, setPick] = useState('')
  const name = person.name ?? t('missing')
  const unitPath = paths.training.businessUnit(unitId ?? person.businessUnit)
  const open = (next: CompliancePanel, id = '') => {
    setPick(id)
    setPanel(next)
  }
  return (
    <>
      <Stack gap={24}>
        <BackLink to={unitPath}>{t(person.businessUnit)}</BackLink>
        <PageHeader status={person.state} title={name} subtitle={detail ? <PersonHeadline record={detail} onOpenPlan={() => open('plan')} /> : person.jobTitle} />
        <TwoColumns
          main={detail ? <Obligations name={name} detail={detail} onPanel={open} /> : <EmptyState title={t('Mandatory trainings')} text={t('The mandatory trainings of this person are not in the demo data.')} />}
          side={<Details view={view} unitPath={unitPath} />}
        />
      </Stack>
      {detail && <CompliancePanels record={detail} referenceDate={view.referenceDate} panel={panel} pick={pick} close={() => setPanel(null)} coursePath={paths.training.course} />}
    </>
  )
}

function NotFound({ unitId }: { unitId: string | undefined }) {
  const { t } = useI18n()
  return (
    <Stack gap={24}>
      <BackLink to={unitId ? paths.training.businessUnit(unitId) : paths.training.businessUnits}>{unitId ? t('Business unit') : t('Business units')}</BackLink>
      <EmptyState title={t('Person not found')} text={t('This person is not active in the selected calculation.')} />
    </Stack>
  )
}

function PersonSkeleton() {
  return (
    <Skeleton>
      <PageHeaderSkeleton />
      <DetailSkeleton />
    </Skeleton>
  )
}

export default function BusinessUnitPerson() {
  const { t } = useI18n()
  const { unitId, personId = '' } = useParams()
  const person = useTrainingPerson(personId)
  const name = person.data?.person.name
  return (
    <Page title={t('Lighthouse · {0}', name ?? t('Person'))} width="wide">
      <AsyncContent resource={person} skeleton={<PersonSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(view) => (view ? <Content unitId={unitId} view={view} /> : <NotFound unitId={unitId} />)}
      </AsyncContent>
    </Page>
  )
}
