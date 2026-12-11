import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Field } from '../../components/Form/Field'
import { TextArea } from '../../components/Form/TextArea'
import { TextField } from '../../components/Form/TextField'
import { Steps } from '../../components/Flow/Steps'
import type { FlowItem } from '../../components/Flow/flowStates'
import { Modal } from '../../components/Modal/Modal'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useI18n } from '../../i18n/useI18n'
import type { RequestsData } from '../../services/types/employee-records'
import { EMPTY_REQUEST, hasErrors, requestErrors, suggestTitles } from './newRequestForm'
import type { NewRequestValues } from './newRequestForm'
import { MiniLines } from './RequestDetailModals'
import styles from './Requests.module.css'

interface FormProps {
  data: RequestsData['newRequest']
  manager: string
  values: NewRequestValues
  tried: boolean
  suggesting: boolean
  change: (patch: Partial<NewRequestValues>, suggesting?: boolean) => void
}

function CourseField({ data, values, tried, suggesting, change }: FormProps) {
  const { t, fmt } = useI18n()
  const query = values.course.trim()
  const suggestions = suggesting ? suggestTitles(data.catalogueTitles, query) : []
  const inCatalogue = data.catalogueTitles.includes(query)
  const note =
    query === ''
      ? t('Pick from the catalogue or type a certification name.')
      : inCatalogue
        ? t('In the catalogue. Catalogue price {0} EUR.', fmt.integer(data.cataloguePriceEur))
        : t('Not in the catalogue. Training will check it as a certification.')
  const error = tried && query === '' ? t('Choose a course or type a certification name.') : undefined
  return (
    <Field id="nr-course" label={t('Course or certification')} note={note} error={error}>
      <div className={styles.combo}>
        <input
          id="nr-course"
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={suggestions.length > 0}
          aria-controls="nr-list"
          autoComplete="off"
          value={values.course}
          onChange={(event) => change({ course: event.target.value }, true)}
          placeholder={t('Search the catalogue')}
          className={styles.input}
        />
        {suggestions.length > 0 && (
          <ul role="listbox" id="nr-list" className={styles.list}>
            {suggestions.map((title) => (
              <li key={title} role="option" aria-selected="false">
                <button type="button" className={`quiet ${styles.option}`} onClick={() => change({ course: title, cost: values.cost || '0' }, false)}>
                  {title}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Field>
  )
}

function RequestForm(props: FormProps) {
  const { t } = useI18n()
  const { values, tried, change, manager } = props
  const errors = requestErrors(values)
  const paid = Number(values.cost) > 0
  return (
    <div className={styles.form}>
      <CourseField {...props} />
      <div className={styles.pair}>
        <div className={styles.pairItem}>
          <TextField
            label={t('Cost in EUR')}
            type="number"
            value={values.cost}
            onChange={(event) => change({ cost: event.target.value })}
            placeholder="0"
            error={tried && errors.cost ? t('Enter the cost, 0 if it is free.') : undefined}
          />
        </div>
        <div className={styles.pairItem}>
          <TextField
            label={t('Duration in hours')}
            type="number"
            value={values.duration}
            onChange={(event) => change({ duration: event.target.value })}
            placeholder="4"
            error={tried && errors.duration ? t('Enter the duration in hours.') : undefined}
          />
        </div>
      </div>
      <TextField
        label={t('Cost centre')}
        value={values.costCentre}
        onChange={(event) => change({ costCentre: event.target.value })}
        placeholder={t('For example CC-100')}
        note={t('Your manager or Finance can give you the code.')}
        error={tried && errors.costCentre ? t('Enter the cost centre.') : undefined}
      />
      <TextArea
        label={t('Justification')}
        value={values.justification}
        onChange={(event) => change({ justification: event.target.value })}
        note={t('{0} reads this first.', manager)}
        error={tried && errors.justification ? t('Explain in at least 10 characters why you need it.') : undefined}
      />
      {paid && <div className={styles.freeNote}>{t('A cost above 0 EUR adds a Finance step after Training.')}</div>}
    </div>
  )
}

function SentSummary({ values, manager }: { values: NewRequestValues; manager: string }) {
  const { t } = useI18n()
  const paid = Number(values.cost) > 0
  const steps: FlowItem[] = [
    { name: t('Manager'), state: 'now', who: manager },
    { name: t('Training'), state: 'locked', who: t('After the Manager') },
    paid ? { name: t('Finance'), state: 'locked', who: t('After Training') } : { name: t('Finance'), state: 'skip', who: t('Not needed, the request is free') },
  ]
  return (
    <div className={styles.sent}>
      <OkMessage>{t('Request sent to {0}.', manager)}</OkMessage>
      <div className={styles.summary}>
        <MiniLines
          items={[
            [t('Course'), values.course],
            [t('Cost'), `${values.cost} EUR`],
            [t('Duration'), `${values.duration} h`],
            [t('Cost centre'), values.costCentre],
          ]}
        />
      </div>
      <div>
        <Steps items={steps} />
      </div>
    </div>
  )
}

export function NewRequestModal({ data, manager, open, onClose }: { data: RequestsData['newRequest']; manager: string; open: boolean; onClose: () => void }) {
  const { t } = useI18n()
  const [values, setValues] = useState<NewRequestValues>(EMPTY_REQUEST)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const [suggesting, setSuggesting] = useState(false)

  const change = (patch: Partial<NewRequestValues>, suggest = false) => {
    setValues({ ...values, ...patch })
    setSuggesting(suggest)
  }
  const submit = () => {
    setTried(true)
    setSent(!hasErrors(requestErrors(values)))
  }
  const reset = () => {
    setValues(EMPTY_REQUEST)
    setTried(false)
    setSent(false)
    setSuggesting(false)
    onClose()
  }

  const footer = sent ? (
    <Button onClick={reset}>{t('Done')}</Button>
  ) : (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button onClick={submit}>{t('Send request')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t('New request')} width={620} footer={footer}>
      {sent ? <SentSummary values={values} manager={manager} /> : <RequestForm data={data} manager={manager} values={values} tried={tried} suggesting={suggesting} change={change} />}
    </Modal>
  )
}
