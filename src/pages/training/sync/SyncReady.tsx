import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Stack, Rows, Row } from '../../../components/Layout/Blocks'
import { PageHeader } from '../../../components/Layout/PageHeader'
import { useI18n } from '../../../i18n/useI18n'
import type { SyncInput } from '../../../services/types/training-ops'
import styles from './Sync.module.css'

function inputDetail(input: SyncInput, t: ReturnType<typeof useI18n>['t'], fmt: ReturnType<typeof useI18n>['fmt']): string {
  if (!input.count) return input.file
  const key = input.count.unit === 'rows' ? '{0} · {1} rows' : '{0} · {1} scenarios'
  return t(key, input.file, fmt.integer(input.count.value))
}

export function SyncReady({ inputs, onRun }: { inputs: readonly SyncInput[]; onRun: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Stack gap={24}>
      <PageHeader
        title={t('Ready to update the IFCAM directory')}
        subtitle={t('All five inputs are loaded. The run changes nothing until you download the files.')}
        actions={<Button onClick={onRun}>{t('Run synchronisation')}</Button>}
      />
      <Rows>
        {inputs.map((input) => (
          <Row key={input.file}>
            <div className={styles.input}>
              <Icon name="check" size={18} strokeWidth={1.6} tone="blue" />
              <div>
                <div className={styles.inputTitle}>{t(input.title)}</div>
                <div className={styles.inputDetail}>{inputDetail(input, t, fmt)}</div>
              </div>
            </div>
          </Row>
        ))}
      </Rows>
      <p className={styles.manual}>{t('24 person-days a year by hand, now one click.')}</p>
    </Stack>
  )
}
