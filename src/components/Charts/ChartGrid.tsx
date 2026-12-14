import { cx } from '../../lib/cx'
import type { AnswerChart } from '../../services/types/ask'
import { DataChart } from './DataChart'
import styles from './ChartGrid.module.css'

export function ChartGrid({ charts }: { charts: readonly AnswerChart[] }) {
  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        {charts.map((chart) => (
          <div key={chart.id} className={cx(styles.cell, chart.type === 'kpi' && styles.wide)}>
            <DataChart chart={chart} />
          </div>
        ))}
      </div>
    </div>
  )
}
