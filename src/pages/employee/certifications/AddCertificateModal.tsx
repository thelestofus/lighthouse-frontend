import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '../../../components/Button/Button'
import { Dropzone } from '../../../components/Files/Dropzone'
import { FileRow } from '../../../components/Files/FileRow'
import { SummaryLines } from '../../../components/Files/SummaryLines'
import { Select } from '../../../components/Form/Select'
import { TextField } from '../../../components/Form/TextField'
import { Icon } from '../../../components/Icon/Icon'
import { Modal } from '../../../components/Modal/Modal'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { Tag } from '../../../components/Tag/Tag'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import { NEW_CERTIFICATE, draftErrors, hasErrors } from '../../../lib/certificateDraft'
import type { CertificateDraft } from '../../../lib/certificateDraft'
import type { Certificate, RenewalPreset } from '../../../services/types/employee-records'
import styles from './AddCertificateModal.module.css'

type Step = 'upload' | 'review' | 'done'

export interface AddCertificateModalProps {
  open: boolean
  onClose: () => void
  preset: RenewalPreset
  certificates: readonly Certificate[]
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
  fileName: string
  certificates: readonly Certificate[]
  onChange: (change: Partial<CertificateDraft>) => void
  onRemove: () => void
}

function ReviewStep({ draft, tried, fileName, certificates, onChange, onRemove }: ReviewProps) {
  const { t, fmt } = useI18n()
  const errors = draftErrors(draft)
  const shown = (field: keyof typeof errors, message: string) => (tried && errors[field] ? t(message) : undefined)
  const options = [
    ...certificates.map((certificate) => ({ value: certificate.id, label: t('{0} · {1} · expired {2}', certificate.id, certificate.name, fmt.date(certificate.expiresOn)) })),
    { value: NEW_CERTIFICATE, label: t('Nothing, it is a new certificate') },
  ]
  return (
    <div className={styles.stack}>
      <div className={styles.hint}>
        <Icon name="spark" size={16} strokeWidth={1.5} />
        <span>{t('Suggested by AI from the file. Please confirm each field.')}</span>
      </div>
      <FileRow name={fileName} onRemove={onRemove} />
      <TextField label={<AiLabel>{t('Name')}</AiLabel>} value={draft.name} onChange={(event) => onChange({ name: event.target.value })} error={shown('name', 'Enter the certificate name.')} />
      <TextField label={<AiLabel>{t('Issuer')}</AiLabel>} value={draft.issuer} onChange={(event) => onChange({ issuer: event.target.value })} error={shown('issuer', 'Enter the issuer.')} />
      <div className={styles.dates}>
        <div className={styles.date}>
          <TextField
            label={<AiLabel>{t('Obtained')}</AiLabel>}
            value={draft.obtained}
            placeholder="dd/mm/yyyy"
            onChange={(event) => onChange({ obtained: event.target.value })}
            error={shown('obtained', 'Use a valid date as dd/mm/yyyy.')}
          />
        </div>
        <div className={styles.date}>
          <TextField
            label={<AiLabel>{t('Expires')}</AiLabel>}
            value={draft.expires}
            placeholder="dd/mm/yyyy"
            onChange={(event) => onChange({ expires: event.target.value })}
            error={shown('expires', 'Use a date after the obtained date, as dd/mm/yyyy.')}
          />
        </div>
      </div>
      <Select label={t('Renews which certificate')} hideLabel={false} full options={options} value={draft.renews} onChange={(renews) => onChange({ renews })} />
      {draft.renews !== NEW_CERTIFICATE && <div className={styles.note}>{t('{0} keeps counting until Training validates this renewal.', draft.renews)}</div>}
    </div>
  )
}

function DoneStep({ draft }: { draft: CertificateDraft }) {
  const { t } = useI18n()
  return (
    <div className={styles.stack}>
      <OkMessage>{t('Sent to Training for validation.')}</OkMessage>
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

export function AddCertificateModal({ open, onClose, preset, certificates }: AddCertificateModalProps) {
  const { t, fmt } = useI18n()
  const empty: CertificateDraft = { name: '', issuer: '', obtained: '', expires: '', renews: preset.renews }
  const [step, setStep] = useState<Step>('upload')
  const [tried, setTried] = useState(false)
  const [draft, setDraft] = useState(empty)

  const choose = () => {
    setStep('review')
    setTried(false)
    setDraft({ name: preset.name, issuer: preset.issuer, obtained: fmt.date(preset.obtainedOn), expires: fmt.date(preset.expiresOn), renews: preset.renews })
  }
  const remove = () => {
    setStep('upload')
    setDraft(empty)
  }
  const submit = () => {
    setTried(true)
    if (!hasErrors(draftErrors(draft))) setStep('done')
  }
  const finish = () => {
    onClose()
    setStep('upload')
    setTried(false)
    setDraft(empty)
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
        <Button onClick={submit}>{t('Submit for validation')}</Button>
      </>
    ),
    done: <Button onClick={finish}>{t('Close')}</Button>,
  }

  return (
    <Modal open={open} onClose={step === 'done' ? finish : onClose} title={t('Add a certificate')} width={620} footer={footers[step]}>
      {step === 'upload' && (
        <Dropzone text={t('Drop the certificate here')}>
          <Button kind="out" onClick={choose}>
            {t('Choose a file')}
          </Button>
        </Dropzone>
      )}
      {step === 'review' && (
        <ReviewStep draft={draft} tried={tried} fileName={preset.fileName} certificates={certificates} onChange={(change) => setDraft({ ...draft, ...change })} onRemove={remove} />
      )}
      {step === 'done' && <DoneStep draft={draft} />}
    </Modal>
  )
}
