import { useScenarios } from '../../hooks/useScenarios'
import { useSelectedScenario } from '../../hooks/useSelectedScenario'
import { useI18n } from '../../i18n/useI18n'
import { Button } from '../Button/Button'
import styles from './ScenarioNotice.module.css'

function SelectedCopyNotice({ scenarioId }: { scenarioId: string }) {
  const { t } = useI18n()
  const { clear } = useSelectedScenario()
  const name = useScenarios(scenarioId).data?.find((scenario) => scenario.id === scenarioId)?.name
  if (name === undefined) return null
  return (
    <div role="status" className={styles.notice}>
      <span>{t('You are viewing the test copy {0}.', name)}</span>
      <Button kind="out" size="sm" onClick={clear}>
        {t('Back to baseline')}
      </Button>
    </div>
  )
}

export function ScenarioNotice() {
  const { scenarioId } = useSelectedScenario()
  return scenarioId === null ? null : <SelectedCopyNotice scenarioId={scenarioId} />
}
