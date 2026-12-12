import { TextArea } from '../../../components/Form/TextArea'
import { TextField } from '../../../components/Form/TextField'
import { useI18n } from '../../../i18n/useI18n'
import { MAX_JUSTIFICATION, budgetCostInvalid } from '../../../lib/certificateDraft'
import type { BudgetDraft } from '../../../lib/certificateDraft'
import styles from './AddCertificateModal.module.css'

interface PaidFieldsProps {
  budget: BudgetDraft
  tried: boolean
  onChange: (change: Partial<BudgetDraft>) => void
}

export function PaidFields({ budget, tried, onChange }: PaidFieldsProps) {
  const { t } = useI18n()
  return (
    <>
      <label className={styles.check}>
        <input type="checkbox" checked={budget.paid} onChange={(event) => onChange({ paid: event.target.checked })} />
        {t('Paid certification')}
      </label>
      {budget.paid && (
        <>
          <TextField
            label={t('Cost in EUR')}
            type="number"
            value={budget.costEur}
            onChange={(event) => onChange({ costEur: event.target.value })}
            error={tried && budgetCostInvalid(budget) ? t('Enter a cost above 0 EUR.') : undefined}
          />
          <TextArea
            label={t('Justification')}
            value={budget.justification}
            maxLength={MAX_JUSTIFICATION}
            onChange={(event) => onChange({ justification: event.target.value })}
          />
          <div className={styles.note}>{t('The cost goes to your manager, then Training and Finance for budget approval. Training validates the certificate separately.')}</div>
        </>
      )}
    </>
  )
}
