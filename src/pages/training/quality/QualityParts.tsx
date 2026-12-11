import { StaticTable } from '../../../components/DataTable'
import { Card, Grid } from '../../../components/Layout/Blocks'
import { Subheading } from '../../../components/Layout/Section'
import { useI18n } from '../../../i18n/useI18n'
import type { QualityData } from '../../../services/types/training-ops'
import styles from './Quality.module.css'

export function LayersTable({ layers }: { layers: QualityData['layers'] }) {
  const { t } = useI18n()
  return (
    <StaticTable
      minWidth={640}
      columns={[{ label: t('Layer'), width: 26 }, { label: t('What it does'), width: 58 }, { label: t('Stopped'), width: 16, align: 'right' }]}
      rows={layers.map((item) => [t(item.layer), t(item.what), item.stopped])}
    />
  )
}

export function ModelsTable({ models }: { models: QualityData['models'] }) {
  const { t } = useI18n()
  return (
    <StaticTable
      minWidth={560}
      columns={[{ label: t('Task'), width: 50 }, { label: t('Model'), width: 28 }, { label: t('Reasoning effort'), width: 22 }]}
      rows={models.map((item) => [t(item.task), t(item.model), t(item.effort)])}
    />
  )
}

export function SpeedAndCost({ speed }: { speed: QualityData['speed'] }) {
  const { t, fmt } = useI18n()
  const metrics = [
    { label: t('Median answer time'), value: `${fmt.number(speed.medianSeconds, 1)} s` },
    { label: t('Slowest 5%'), value: `${fmt.number(speed.slowestFivePercentSeconds, 1)} s` },
    { label: t('Cost per answer'), value: `US$ ${fmt.number(speed.costPerAnswer.amount, 2)}` },
  ]
  return (
    <section className={styles.speed}>
      <Subheading title={t('Speed and cost')} />
      <Grid min={200} gap={12}>
        {metrics.map((metric) => (
          <div key={metric.label} className={styles.metric}>
            <div className={styles.metricLabel}>{metric.label}</div>
            <div className={styles.metricValue}>{metric.value}</div>
          </div>
        ))}
      </Grid>
    </section>
  )
}

function DataList({ title, items }: { title: string; items: readonly string[] }) {
  const { t } = useI18n()
  return (
    <Card>
      <b className={styles.listTitle}>{title}</b>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item}>{t(item)}</li>
        ))}
      </ul>
    </Card>
  )
}

export function DataSharing({ sent, never }: { sent: readonly string[]; never: readonly string[] }) {
  const { t } = useI18n()
  return (
    <section>
      <Grid min={300} gap={16}>
        <DataList title={t('Sent to the model')} items={sent} />
        <DataList title={t('Never sent')} items={never} />
      </Grid>
    </section>
  )
}
