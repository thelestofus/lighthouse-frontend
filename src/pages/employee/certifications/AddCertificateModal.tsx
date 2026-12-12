import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { LearningProblemText } from '../../../components/Async/LearningProblemText'
import { Button } from '../../../components/Button/Button'
import { Dropzone } from '../../../components/Files/Dropzone'
import { FileRow } from '../../../components/Files/FileRow'
import { SummaryLines } from '../../../components/Files/SummaryLines'
import { DateField } from '../../../components/Form/DateField'
import { Select } from '../../../components/Form/Select'
import { TextField } from '../../../components/Form/TextField'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { Tag } from '../../../components/Tag/Tag'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useCertificateReading } from '../../../hooks/useCertificateReading'
import { useLearningAction } from '../../../hooks/useLearningAction'
import { useI18n } from '../../../i18n/useI18n'
import { NEW_CERTIFICATE, NO_BUDGET, budgetCostInvalid, draftErrors, hasErrors, parseCostEur } from '../../../lib/certificateDraft'
import { toIsoDate } from '../../../lib/dayMonthYear'
import { evidenceFileProblem } from '../../../lib/evidenceFile'
import type { EvidenceFileProblem } from '../../../lib/evidenceFile'
import { registerCertification } from '../../../services/certifications'
import type { BudgetDraft, CertificateDraft } from '../../../lib/certificateDraft'
import type { Certificate, RenewalPreset } from '../../../services/types/employee-records'
import { EvidenceUpload } from './EvidenceUpload'
import { PaidFields } from './PaidFields'
import styles from './AddCertificateModal.module.css'

type Step = 'upload' | 'review' | 'done'

export interface AddCertificateModalProps {
  open: boolean
  onClose: () => void
  preset: RenewalPreset
  certificates: readonly Certificate[]
  onRegistered?: () => void
}

function AiLabel({ children }: { children: string }) {
  const { t } = useI18n()
  return (
    <span className={styles.aiLabel}>
      {children}
      <Tag tone="ai">{t('Suggested by AI')}</Tag>
    </span>
  )
}

interface ReviewProps {
  draft: CertificateDraft
  tried: boolean
  suggested: boolean
  askRoleRelevant: boolean
  roleRelevant: boolean
  onRoleRelevant: (value: boolean) => void
  budget: BudgetDraft
  onBudget: (change: Partial<BudgetDraft>) => void
  fileName: string
  certificates: readonly Certificate[]
  onChange: (change: Partial<CertificateDraft>) => void
  onRemove: () => void
}

function ReviewStep({ draft, tried, suggested, askRoleRelevant, roleRelevant, onRoleRelevant, budget, onBudget, fileName, certificates, onChange, onRemove }: ReviewProps) {
  const { t, fmt } = useI18n()
  const errors = draftErrors(draft)
  const label = (text: string) => (suggested ? <AiLabel>{text}</AiLabel> : text)
  const shown = (field: keyof typeof errors, message: string) => (tried && errors[field] ? t(message) : undefined)
  const options = [
    ...certificates.map((certificate) => ({ value: certificate.id, label: t('{0} · {1} · expired {2}', certificate.id, certificate.name, fmt.date(certificate.expiresOn)) })),
    { value: NEW_CERTIFICATE, label: t('Nothing, it is a new certificate') },
  ]
  return (
    <div className={styles.stack}>
      {suggested && (
        <div className={styles.hint}>
          <Icon name="spark" size={16} strokeWidth={1.5} />
          <span>{t('Suggested by AI from the file. Please confirm each field.')}</span>
        </div>
      )}
      <FileRow name={fileName} onRemove={onRemove} />
      <TextField label={label(t('Name'))} value={draft.name} onChange={(event) => onChange({ name: event.target.value })} error={shown('name', 'Enter the certificate name.')} />
      <TextField label={label(t('Issuer'))} value={draft.issuer} onChange={(event) => onChange({ issuer: event.target.value })} error={shown('issuer', 'Enter the issuer.')} />
      <div className={styles.dates}>
        <div className={styles.date}>
          <DateField
            label={label(t('Obtained'))}
            value={draft.obtained}
            onChange={(obtained) => onChange({ obtained })}
            error={shown('obtained', 'Choose the date you obtained it.')}
          />
        </div>
        <div className={styles.date}>
          <DateField
            label={label(t('Expires'))}
            value={draft.expires}
            min={toIsoDate(draft.obtained) || undefined}
            onChange={(expires) => onChange({ expires })}
            error={shown('expires', 'Choose an expiry date after the obtained date.')}
          />
        </div>
      </div>
      <Select label={t('Renews which certificate')} hideLabel={false} full options={options} value={draft.renews} onChange={(renews) => onChange({ renews })} />
      {askRoleRelevant && (
        <label className={styles.check}>
          <input type="checkbox" checked={roleRelevant} onChange={(event) => onRoleRelevant(event.target.checked)} />
          {t('Role relevant')}
        </label>
      )}
      <PaidFields budget={budget} tried={tried} onChange={onBudget} />
      {draft.renews !== NEW_CERTIFICATE && <div className={styles.note}>{t('{0} keeps counting until Training validates this renewal.', draft.renews)}</div>}
    </div>
  )
}

function ReadingStep({ fileName, onRemove }: { fileName: string; onRemove: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.stack}>
      <div className={styles.hint} role="status">
        <Icon name="spark" size={16} strokeWidth={1.5} />
        <span>{t('Reading the certificate…')}</span>
      </div>
      <FileRow name={fileName} onRemove={onRemove} />
    </div>
  )
}

function DoneStep({ draft, paid }: { draft: CertificateDraft; paid: boolean }) {
  const { t } = useI18n()
  return (
    <div className={styles.stack}>
      <OkMessage>{t('Sent to Training for validation.')}</OkMessage>
      {paid && <OkMessage>{t('The budget request was sent to your manager.')}</OkMessage>}
      <div className={styles.summary}>
        <SummaryLines
          items={[
            [t('Name'), draft.name],
            [t('Issuer'), draft.issuer],
            [t('Obtained'), draft.obtained],
            [t('Expires'), draft.expires],
            [t('State'), <StateBadge state="Pending" label={t('Pending validation')} />],
          ]}
        />
      </div>
      <div className={styles.muted}>{t('It creates no obligation until Training validates it.')}</div>
    </div>
  )
}

export function AddCertificateModal({ open, onClose, preset, certificates, onRegistered }: AddCertificateModalProps) {
  const { t, fmt } = useI18n()
  const demo = preset.fileName !== ''
  const empty: CertificateDraft = { name: '', issuer: '', obtained: '', expires: '', renews: preset.renews }
  const [step, setStep] = useState<Step>('upload')
  const [tried, setTried] = useState(false)
  const [draft, setDraft] = useState(empty)
  const [file, setFile] = useState<File | null>(null)
  const [fileProblem, setFileProblem] = useState<EvidenceFileProblem | null>(null)
  const [roleRelevant, setRoleRelevant] = useState(false)
  const [budget, setBudget] = useState(NO_BUDGET)
  const [suggested, setSuggested] = useState(false)
  const reader = useCertificateReading()
  const attempt = useRef(crypto.randomUUID())
  const sending = useLearningAction((evidence: File) =>
    registerCertification(
      {
        name: draft.name.trim(),
        issuer: draft.issuer.trim(),
        obtainedDate: toIsoDate(draft.obtained),
        expirationDate: toIsoDate(draft.expires),
        roleRelevant,
        renewsCertificationId: draft.renews === NEW_CERTIFICATE ? null : draft.renews,
        paid: budget.paid,
        costEur: budget.paid ? parseCostEur(budget.costEur) : null,
        justification: budget.paid ? budget.justification.trim() || null : null,
      },
      evidence,
      attempt.current,
    ),
  )

  const choose = (chosen: File) => {
    const problem = evidenceFileProblem(chosen)
    setFileProblem(problem)
    if (problem) return
    setFile(chosen)
    setStep('review')
    setTried(false)
    setSuggested(false)
    sending.reset()
    void reader.read(chosen).then((suggestion) => {
      if (!suggestion) return
      setDraft((current) => ({ ...current, ...suggestion }))
      setSuggested(true)
    })
  }
  const chooseDemo = () => {
    setFile(new File([], preset.fileName))
    setStep('review')
    setTried(false)
    setDraft({ name: preset.name, issuer: preset.issuer, obtained: fmt.date(preset.obtainedOn), expires: fmt.date(preset.expiresOn), renews: preset.renews })
  }
  const remove = () => {
    reader.cancel()
    setStep('upload')
    setFile(null)
    setDraft(empty)
    setSuggested(false)
    sending.reset()
  }
  const submit = async () => {
    setTried(true)
    if (!file || reader.reading || hasErrors(draftErrors(draft)) || budgetCostInvalid(budget)) return
    if (await sending.submit(file)) {
      attempt.current = crypto.randomUUID()
      setStep('done')
    }
  }
  const finish = () => {
    if (step === 'done') onRegistered?.()
    onClose()
    setStep('upload')
    setTried(false)
    setDraft(empty)
    setFile(null)
    setFileProblem(null)
    setRoleRelevant(false)
    setBudget(NO_BUDGET)
    setSuggested(false)
    reader.cancel()
    sending.reset()
  }

  const cancel = (
    <Button kind="out" onClick={onClose}>
      {t('Cancel')}
    </Button>
  )
  const footers: Record<Step, ReactNode> = {
    upload: cancel,
    review: (
      <>
        {cancel}
        <Button busy={sending.busy} disabled={reader.reading} onClick={submit}>
          {t('Submit for validation')}
        </Button>
      </>
    ),
    done: <Button onClick={finish}>{t('Close')}</Button>,
  }

  return (
    <Modal open={open} onClose={step === 'done' ? finish : onClose} title={t('Add a certificate')} width={620} footer={footers[step]}>
      {step === 'upload' &&
        (demo ? (
          <Dropzone text={t('Drop the certificate here')}>
            <Button kind="out" onClick={chooseDemo}>
              {t('Choose a file')}
            </Button>
          </Dropzone>
        ) : (
          <EvidenceUpload dropText={t('Drop the certificate here')} onFile={choose} fileProblem={fileProblem} />
        ))}
      {step === 'review' && reader.reading && <ReadingStep fileName={file?.name ?? ''} onRemove={remove} />}
      {step === 'review' && !reader.reading && (
        <>
          <ReviewStep
            draft={draft}
            tried={tried}
            suggested={demo || suggested}
            askRoleRelevant={!demo}
            roleRelevant={roleRelevant}
            onRoleRelevant={setRoleRelevant}
            budget={budget}
            onBudget={(change) => setBudget({ ...budget, ...change })}
            fileName={file?.name ?? ''}
            certificates={certificates}
            onChange={(change) => setDraft({ ...draft, ...change })}
            onRemove={remove}
          />
          {sending.problem && <LearningProblemText problem={sending.problem} subject="certificate" />}
        </>
      )}
      {step === 'done' && <DoneStep draft={draft} paid={budget.paid} />}
    </Modal>
  )
}
