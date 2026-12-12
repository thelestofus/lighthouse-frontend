import { Button } from '../../../components/Button/Button'
import { Select } from '../../../components/Form/Select'
import { useI18n } from '../../../i18n/useI18n'
import type { RuleScenario, ScenarioChoice } from '../../../services/types/training-ops'
import { LastChanged } from './LastChanged'
import styles from './Rules.module.css'

const BASELINE_VALUE = 'baseline'

interface ScenarioPickerProps {
  scenario: RuleScenario
  scenarios: ScenarioChoice[]
  busy: boolean
  onSelect: (id: string | null) => void
  onCreate: () => void
}

export function ScenarioPicker({ scenario, scenarios, busy, onSelect, onCreate }: ScenarioPickerProps) {
  const { t } = useI18n()
  const options = [{ value: BASELINE_VALUE, label: t('Baseline') }, ...scenarios.map((choice) => ({ value: choice.id, label: choice.name }))]
  return (
    <section className={styles.scenarioSection}>
      <div className={styles.scenarioControls}>
        <Select id="scenario" label={t('Scenario')} hideLabel={false} options={options} value={scenario.id ?? BASELINE_VALUE} onChange={(value) => onSelect(value === BASELINE_VALUE ? null : value)} minWidth={240} />
        <Button kind="out" busy={busy} onClick={onCreate}>
          {t('New test copy')}
        </Button>
      </div>
      {scenario.editable ? <LastChanged changedBy={scenario.changedBy} changedAt={scenario.changedAt} /> : <div className={styles.hint}>{t('The baseline cannot be changed. Choose a test copy or create a new one to edit the values.')}</div>}
    </section>
  )
}
