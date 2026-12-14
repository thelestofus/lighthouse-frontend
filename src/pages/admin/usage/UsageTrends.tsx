import { useMemo } from 'react'
import { PrintButton } from '../../../components/Button/PrintButton'
import { ChartGrid } from '../../../components/Charts/ChartGrid'
import { Stack } from '../../../components/Layout/Blocks'
import { useI18n } from '../../../i18n/useI18n'
import { usageTrends } from '../../../lib/usageTrends'
import type { UsageReport } from '../../../services/administration'
import { roleText, tierText } from './UsageParts'
import styles from './Usage.module.css'

export function UsageTrends({ report }: { report: UsageReport }) {
  const { t } = useI18n()
  const charts = useMemo(() => usageTrends(report, t, { model: (key) => key ?? t('No model'), route: (key) => tierText(key, t), role: (key) => roleText(key, t) }), [report, t])
  return (
    <Stack gap={16}>
      <div className={styles.trendActions}>
        <PrintButton kind="out" />
      </div>
      <ChartGrid charts={charts} />
    </Stack>
  )
}
