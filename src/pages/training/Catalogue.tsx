import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { ButtonLink } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { ReportsTab } from '../../components/Reports/ReportsTab'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { Tabs } from '../../components/Tabs/Tabs'
import { useCatalogueAdmin } from '../../hooks/useCatalogueAdmin'
import { useI18n } from '../../i18n/useI18n'
import { dataSource } from '../../services/client'
import type { ReportId } from '../../services/types/analytics'
import type { CatalogueAdmin } from '../../services/types/training-admin'
import { LearningPaths } from '../learningPaths/LearningPaths'
import { CatalogueTable, DURATION_MISSING, useCatalogueTable } from './CatalogueTable'
import { CataloguePanels } from './CataloguePanels'
import type { CataloguePanel } from './CataloguePanels'

type CatalogueTab = 'courses' | 'paths' | 'analytics'

const REPORTS: readonly ReportId[] = ['catalogue']

function CatalogueSubtitle({ catalogue, open }: { catalogue: CatalogueAdmin; open: (panel: CataloguePanel) => void }) {
  const { tr } = useI18n()
  const missing = <NumButton onClick={() => open('miss')}>{catalogue.missingDurationCount}</NumButton>
  const duplicates = <NumButton onClick={() => open('dup')}>{catalogue.duplicateCourseCount}</NumButton>
  if (catalogue.activeCount === catalogue.total) {
    return tr('{0} courses, all active. {1} have no duration, none has a provider description and {2} share a title.', catalogue.total, missing, duplicates)
  }
  return tr('{0} courses, {1} active. {2} have no duration, none has a provider description and {3} share a title.', catalogue.total, catalogue.activeCount, missing, duplicates)
}

function CatalogueContent({ catalogue }: { catalogue: CatalogueAdmin }) {
  const { t } = useI18n()
  const [panel, setPanel] = useState<CataloguePanel | null>(null)
  const [tab, setTab] = useState<CatalogueTab>('courses')
  const { table, columns } = useCatalogueTable(catalogue)
  const tabs = [
    { key: 'courses', label: t('Courses') },
    ...(dataSource() === 'api' ? [{ key: 'paths', label: t('Learning paths') }] : []),
    { key: 'analytics', label: t('Analytics') },
  ]

  const showMissing = () => {
    table.setFilter('duration', DURATION_MISSING)
    setTab('courses')
    setPanel(null)
  }
  const showDuplicates = (title: string) => {
    table.pickSuggestion(title)
    setTab('courses')
    setPanel(null)
  }

  return (
    <>
      <PageHeader
        title={t('Catalogue')}
        subtitle={<CatalogueSubtitle catalogue={catalogue} open={setPanel} />}
        actions={
          tab !== 'paths' && <ButtonLink to={paths.training.newCourse}>
            <Icon name="add" size={16} strokeWidth={1.8} />
            {t('Add course')}
          </ButtonLink>
        }
      />
      <Stack gap={24}>
        <Tabs items={tabs} active={tab} onSelect={(key) => setTab(key as CatalogueTab)} />
        {tab === 'courses' && <CatalogueTable catalogue={catalogue} table={table} columns={columns} />}
        {tab === 'paths' && <LearningPaths courses={catalogue.courses} />}
        {tab === 'analytics' && <ReportsTab ids={REPORTS} />}
      </Stack>
      <CataloguePanels catalogue={catalogue} panel={panel} onClose={() => setPanel(null)} onShowMissing={showMissing} onShowDuplicates={showDuplicates} />
    </>
  )
}

export default function Catalogue() {
  const { t } = useI18n()
  const catalogue = useCatalogueAdmin()
  return (
    <Page title={t('Lighthouse · Catalogue')} width="wide">
      <AsyncContent resource={catalogue} skeleton={<TablePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <CatalogueContent catalogue={data} />}
      </AsyncContent>
    </Page>
  )
}
