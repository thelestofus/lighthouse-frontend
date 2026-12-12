import { Button } from '../../../components/Button/Button'
import { Select } from '../../../components/Form/Select'
import { Subheading } from '../../../components/Layout/Section'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import type { RulesData } from '../../../services/types/training-ops'
import { LastChanged } from './LastChanged'
import type { useFrequencyForm } from './useFrequencyForm'
import styles from './Rules.module.css'

interface FrequencySectionProps {
  data: RulesData
  form: ReturnType<typeof useFrequencyForm>
  busy: boolean
}

export function FrequencySection({ data, form, busy }: FrequencySectionProps) {
  const { t } = useI18n()
  const options = data.notification.options.map((option) => ({ value: option, label: t(option) }))
  return (
    <section>
      <Subheading title={t('Notification frequency')} note={t('Editable by Training')} />
      <div className={styles.parameter}>
        <span className={styles.parameterLabel}>{t(data.notification.label)}</span>
        <Select id="ppn" label={t(data.notification.label)} options={options} value={form.value} onChange={form.setValue} minWidth={240} />
      </div>
      {data.scenarios !== null && (
        <>
          <div className={styles.hint}>{t('This setting applies to all notifications, not only to this test copy.')}</div>
          <LastChanged changedBy={data.notification.changedBy} changedAt={data.notification.changedAt} />
        </>
      )}
      <div className={styles.sectionActions}>
        <Button kind="out" disabled={busy} onClick={form.restore}>
          {t('Restore default frequency')}
        </Button>
        <Button disabled={busy || !form.changed} onClick={form.save}>
          {t('Save frequency')}
        </Button>
      </div>
      {form.flash === 'saved' && <OkMessage>{t('Notification frequency saved.')}</OkMessage>}
      {form.flash === 'restored' && <OkMessage>{t('Notification frequency restored to the default.')}</OkMessage>}
    </section>
  )
}
