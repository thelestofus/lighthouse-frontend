import { StaticTable } from '../../../components/DataTable'
import { Facts } from '../../../components/Layout/Blocks'
import { PageHeader } from '../../../components/Layout/PageHeader'
import { Section } from '../../../components/Layout/Section'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { QualityItem, QualityRun } from '../../../services/types/training-ops'

function ItemResult({ item }: { item: QualityItem }) {
  const { t } = useI18n()
  if (item.matched === null) return <StateBadge state="Not executed" />
  return item.matched ? <StateBadge state="Passed" label={t('Matched')} /> : <StateBadge state="Failed" label={t('Did not match')} />
}

export function QualityRunView({ run }: { run: QualityRun }) {
  const { t, fmt } = useI18n()
  const { counts } = run
  return (
    <>
      <PageHeader
        title={t('{0} of {1} answers matched the dashboard', counts.matched, counts.total)}
        subtitle={t('{0} did not match and {1} were not executed.', counts.mismatched, counts.notExecuted)}
      />
      <Facts
        items={[
          { label: t('Executed on'), value: fmt.date(run.executedAt.slice(0, 10)) },
          { label: t('Mode'), value: run.mode },
          { label: t('Environment'), value: run.environment },
        ]}
      />
      <Section title={t('Questions and answers')}>
        <StaticTable
          minWidth={860}
          columns={[
            { label: t('Question'), width: 34 },
            { label: t('Metric'), width: 14 },
            { label: t('Expected'), width: 18 },
            { label: t('Actual'), width: 18 },
            { label: t('Result'), width: 16 },
          ]}
          rows={run.items.map((item) => [item.question, item.metric, item.expected, item.matched === null ? '' : item.actual, <ItemResult key={item.position} item={item} />])}
        />
      </Section>
    </>
  )
}
