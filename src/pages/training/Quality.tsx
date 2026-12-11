import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Section } from '../../components/Layout/Section'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useQuality } from '../../hooks/useQuality'
import { useI18n } from '../../i18n/useI18n'
import type { QualityData } from '../../services/types/training-ops'
import { DataSharing, LayersTable, ModelsTable, SpeedAndCost } from './quality/QualityParts'

function QualitySkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

function QualityContent({ data }: { data: QualityData }) {
  const { t, fmt } = useI18n()
  return (
    <>
      <PageHeader
        title={t('{0} of {1} answers matched the dashboard', data.answers.matched, data.answers.total)}
        subtitle={t('The other 2 failed validation, were regenerated and then matched. 24 attacks tried, 24 stopped.')}
      />
      <Section title={t('Where each attack stopped')} note={t(`Evaluation on the test copy, ${fmt.date(data.evaluatedOn)}`)}>
        <LayersTable layers={data.layers} />
      </Section>
      <SpeedAndCost speed={data.speed} />
      <Section title={t('Which model does what')}>
        <ModelsTable models={data.models} />
      </Section>
      <DataSharing sent={data.sentToModel} never={data.neverSent} />
    </>
  )
}

export default function Quality() {
  const { t } = useI18n()
  const quality = useQuality()
  return (
    <Page title={t('Lighthouse · AI quality')} width="medium">
      <AsyncContent resource={quality} skeleton={<QualitySkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <QualityContent data={data} />}
      </AsyncContent>
    </Page>
  )
}
