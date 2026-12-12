import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Stack, Rows, Row } from '../../../components/Layout/Blocks'
import { PageHeader } from '../../../components/Layout/PageHeader'
import type { SyncProblem } from '../../../hooks/syncProblem'
import { useI18n } from '../../../i18n/useI18n'
import type { SyncInput } from '../../../services/types/training-ops'
import styles from './Sync.module.css'
import { SyncProblemText } from './SyncProblemText'

function inputDetail(input: SyncInput, t: ReturnType<typeof useI18n>['t'], fmt: ReturnType<typeof useI18n>['fmt']): string {
  if (!input.count) return input.file
  const key = input.count.unit === 'rows' ? '{0} · {1} rows' : '{0} · {1} scenarios'
  return t(key, input.file, fmt.integer(input.count.value))
}

interface SyncReadyProps {
  inputs: readonly SyncInput[]
  onRun: () => void
  busy: boolean
  problem: SyncProblem | null
}

export function SyncReady({ inputs, onRun, busy, problem }: SyncReadyProps) {
  const { t, fmt } = useI18n()
  const subtitle = inputs.length > 0 ? t('All five inputs are loaded. The run changes nothing until you download the files.') : t('The run changes nothing until you download the files.')
  return (
    <Stack gap={24}>
      <PageHeader
        title={t('Ready to update the IFCAM directory')}
        subtitle={subtitle}
        actions={
          <Button busy={busy} onClick={onRun}>
            {t('Run synchronisation')}
          </Button>
        }
      />
      {busy && (
        <div role="status" className={styles.running}>
          <div className={styles.track}>
            <div className={styles.indeterminate} />
          </div>
          <span>{t('Comparing the directory with HR…')}</span>
        </div>
      )}
      {problem && <SyncProblemText problem={problem} subject="run" />}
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
    </Stack>
  )
}
