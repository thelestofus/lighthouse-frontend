import { Icon } from '../../../components/Icon/Icon'
import { Subheading } from '../../../components/Layout/Section'
import { useI18n } from '../../../i18n/useI18n'
import { isWholeNumberText } from '../../../services/rules'
import type { RulesData } from '../../../services/types/training-ops'
import type { Draft } from './rulesForm'
import styles from './Rules.module.css'

interface ParametersProps {
  data: RulesData
  draft: Draft
  showError: boolean
  disabled: boolean
  onParam: (index: number, value: string) => void
}

export function Parameters({ data, draft, showError, disabled, onParam }: ParametersProps) {
  const { t } = useI18n()
  return (
    <section>
      <Subheading title={t('Parameters')} note={t('Editable by Training')} />
      {data.parameters.map((parameter, index) => (
        <div key={parameter.id} className={styles.parameter}>
          <label htmlFor={parameter.id} className={styles.parameterLabel}>
            {t(parameter.label)}
          </label>
          <span className={styles.parameterControl}>
            <input
              id={parameter.id}
              type="text"
              inputMode="numeric"
              value={draft.params[index]}
              disabled={disabled}
              aria-invalid={showError && !isWholeNumberText(draft.params[index]) ? true : undefined}
              onChange={(event) => onParam(index, event.target.value)}
              className={styles.parameterInput}
            />
            <span className={styles.parameterUnit}>{parameter.unit}</span>
          </span>
        </div>
      ))}
      {showError && (
        <div role="alert" className={styles.alert}>
          <Icon name="bang" />
          {t('Use whole numbers for the five parameters.')}
        </div>
      )}
    </section>
  )
}
