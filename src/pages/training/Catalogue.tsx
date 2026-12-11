import { useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { ButtonLink } from '../../components/Button/Button'
import { Icon } from '../../components/Icon/Icon'
import { PageHeader } from '../../components/Layout/PageHeader'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { TablePageSkeleton } from '../../components/Skeleton/Composed'
import { useCatalogueAdmin } from '../../hooks/useCatalogueAdmin'
import { useI18n } from '../../i18n/useI18n'
import type { CatalogueAdmin } from '../../services/types/training-admin'
import { CatalogueTable, DURATION_MISSING, useCatalogueTable } from './CatalogueTable'
import { CataloguePanels } from './CataloguePanels'
import type { CataloguePanel } from './CataloguePanels'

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
  const { table, columns } = useCatalogueTable(catalogue)

  const showMissing = () => {
    table.setFilter('duration', DURATION_MISSING)
    setPanel(null)
  }
  const showDuplicates = (title: string) => {
    table.pickSuggestion(title)
    setPanel(null)
  }

  return (
    <>
      <PageHeader
        title={t('Catalogue')}
        subtitle={<CatalogueSubtitle catalogue={catalogue} open={setPanel} />}
        actions={
          <ButtonLink to={paths.training.newCourse}>
            <Icon name="add" size={16} strokeWidth={1.8} />
            {t('Add course')}
          </ButtonLink>
        }
      />
      <CatalogueTable catalogue={catalogue} table={table} columns={columns} />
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
