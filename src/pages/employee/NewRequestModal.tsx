import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Field } from '../../components/Form/Field'
import { TextArea } from '../../components/Form/TextArea'
import { TextField } from '../../components/Form/TextField'
import { Steps } from '../../components/Flow/Steps'
import type { FlowItem } from '../../components/Flow/flowStates'
import { Modal } from '../../components/Modal/Modal'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useSendRequest } from '../../hooks/useSendRequest'
import { useI18n } from '../../i18n/useI18n'
import { ApiError } from '../../services/api'
import type { NewRequestCourse, RequestsData } from '../../services/types/employee-records'
import { EMPTY_REQUEST, hasErrors, requestErrors, suggestTitles } from './newRequestForm'
import type { NewRequestValues, RequestRules } from './newRequestForm'
import { MiniLines } from './RequestDetailModals'
import styles from './Requests.module.css'

interface FormProps {
  data: RequestsData['newRequest']
  manager: string
  values: NewRequestValues
  tried: boolean
  suggesting: boolean
  serverFields: readonly string[]
  change: (patch: Partial<NewRequestValues>, suggesting?: boolean) => void
}

function courseNote(data: FormProps['data'], course: NewRequestCourse | undefined, query: string, t: (key: string, ...values: (string | number)[]) => string, price: string): string {
  if (query === '') return data.askCostDetails ? t('Pick from the catalogue or type a certification name.') : t('Pick a course from the catalogue.')
  if (course) return t('In the catalogue. Catalogue price {0} EUR.', price)
  return data.askCostDetails ? t('Not in the catalogue. Training will check it as a certification.') : t('Pick a course from the catalogue.')
}

function courseError(data: FormProps['data'], query: string, known: boolean, tried: boolean, serverFields: readonly string[], t: (key: string) => string): string | undefined {
  if (tried && (query === '' || (!data.askCostDetails && !known))) return data.askCostDetails ? t('Choose a course or type a certification name.') : t('Choose a course from the catalogue.')
  if (serverFields.includes('courseId')) return t('Choose a course from the catalogue.')
  return undefined
}

function CourseField({ data, values, tried, suggesting, serverFields, change }: FormProps) {
  const { t, fmt } = useI18n()
  const query = values.course.trim()
  const suggestions = suggesting ? suggestTitles(data.courses.map((course) => course.title), query) : []
  const course = data.courses.find((candidate) => candidate.title === query)
  const note = courseNote(data, course, query, t, fmt.integer(course?.costEur ?? 0))
  const error = courseError(data, query, course !== undefined, tried, serverFields, t)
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

function rulesFor(data: FormProps['data'], values: NewRequestValues): RequestRules {
  return { askCostDetails: data.askCostDetails, inCatalogue: data.courses.some((course) => course.title === values.course.trim()) }
}

function costOf(data: FormProps['data'], values: NewRequestValues): number {
  if (data.askCostDetails) return Number(values.cost)
  return data.courses.find((course) => course.title === values.course.trim())?.costEur ?? 0
}

function RequestForm(props: FormProps) {
  const { t } = useI18n()
  const { data, values, tried, change, manager, serverFields } = props
  const errors = requestErrors(values, rulesFor(data, values))
  const paid = costOf(data, values) > 0
  return (
    <div className={styles.form}>
      <CourseField {...props} />
      {data.askCostDetails && (
        <>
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
        </>
      )}
      <TextArea
        label={t('Justification')}
        value={values.justification}
        onChange={(event) => change({ justification: event.target.value })}
        note={t('{0} reads this first.', manager)}
        error={(tried && errors.justification) || serverFields.includes('justification') ? t('Explain in at least 10 characters why you need it.') : undefined}
      />
      {paid && <div className={styles.freeNote}>{t('A cost above 0 EUR adds a Finance step after Training.')}</div>}
    </div>
  )
}

function SentSummary({ values, manager, cost, askCostDetails }: { values: NewRequestValues; manager: string; cost: number; askCostDetails: boolean }) {
  const { t, fmt } = useI18n()
  const paid = cost > 0
  const steps: FlowItem[] = [
    { name: t('Manager'), state: 'now', who: manager },
    { name: t('Training'), state: 'locked', who: t('After the Manager') },
    paid ? { name: t('Finance'), state: 'locked', who: t('After Training') } : { name: t('Finance'), state: 'skip', who: t('Not needed, the request is free') },
  ]
  const lines: Array<readonly [string, string]> = askCostDetails
    ? [
        [t('Course'), values.course],
        [t('Cost'), `${values.cost} EUR`],
        [t('Duration'), `${values.duration} h`],
        [t('Cost centre'), values.costCentre],
      ]
    : [
        [t('Course'), values.course],
        [t('Cost'), `${fmt.integer(cost)} EUR`],
      ]
  return (
    <div className={styles.sent}>
      <OkMessage>{t('Request sent to {0}.', manager)}</OkMessage>
      <div className={styles.summary}>
        <MiniLines items={lines} />
      </div>
      <div>
        <Steps items={steps} />
      </div>
    </div>
  )
}

export function failureText(error: unknown, t: (key: string, ...values: (string | number)[]) => string): string | null {
  if (error === null) return null
  if (!(error instanceof ApiError)) return t('The request could not be sent. Nothing was saved.')
  if (error.kind === 'invalid') return t('Check the fields marked above.')
  if (error.problemType === 'course-mandatory') return t('This course is mandatory for you, so it cannot be requested.')
  if (error.kind === 'conflict') return t('The course is no longer available or you have no manager. The list was refreshed, check it and try again.')
  if (error.kind === 'tooManyRequests') return t('Too many requests in a short time. Try again in {0} seconds.', error.retryAfterSeconds ?? 0)
  return t('The request could not be sent. Nothing was saved.')
}

export function serverFieldsOf(error: unknown): string[] {
  return error instanceof ApiError && error.kind === 'invalid' ? error.fieldErrors.map((entry) => entry.field) : []
}

interface ModalProps {
  data: RequestsData['newRequest']
  manager: string
  open: boolean
  onClose: () => void
  onReload: () => void
}

export function NewRequestModal({ data, manager, open, onClose, onReload }: ModalProps) {
  const { t } = useI18n()
  const [values, setValues] = useState<NewRequestValues>(EMPTY_REQUEST)
  const [tried, setTried] = useState(false)
  const [sent, setSent] = useState(false)
  const [suggesting, setSuggesting] = useState(false)
  const sending = useSendRequest(onReload)

  const change = (patch: Partial<NewRequestValues>, suggest = false) => {
    setValues({ ...values, ...patch })
    setSuggesting(suggest)
    sending.renew()
  }
  const submit = async () => {
    setTried(true)
    if (hasErrors(requestErrors(values, rulesFor(data, values)))) return
    const course = data.courses.find((candidate) => candidate.title === values.course.trim())
    const done = await sending.send({ courseId: course?.id ?? '', justification: values.justification.trim() })
    if (done) {
      setSent(true)
      onReload()
    }
  }
  const reset = () => {
    setValues(EMPTY_REQUEST)
    setTried(false)
    setSent(false)
    setSuggesting(false)
    sending.renew()
    onClose()
  }

  const footer = sent ? (
    <Button onClick={reset}>{t('Done')}</Button>
  ) : (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button onClick={submit} busy={sending.busy} disabled={sending.waiting}>
        {t('Send request')}
      </Button>
    </>
  )
  const failure = failureText(sending.error, t)
  return (
    <Modal open={open} onClose={onClose} title={t('New request')} width={620} footer={footer}>
      {sent ? (
        <SentSummary values={values} manager={manager} cost={costOf(data, values)} askCostDetails={data.askCostDetails} />
      ) : (
        <>
          <RequestForm data={data} manager={manager} values={values} tried={tried} suggesting={suggesting} serverFields={serverFieldsOf(sending.error)} change={change} />
          {failure && <p role="alert" className={styles.failure}>{failure}</p>}
        </>
      )}
    </Modal>
  )
}
