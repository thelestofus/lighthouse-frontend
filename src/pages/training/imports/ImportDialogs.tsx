import { useRef, useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Dropzone } from '../../../components/Files/Dropzone'
import { Icon } from '../../../components/Icon/Icon'
import { Progress } from '../../../components/Progress/Progress'
import { Facts } from '../../../components/Layout/Blocks'
import { Modal } from '../../../components/Modal/Modal'
import { Tag } from '../../../components/Tag/Tag'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useI18n } from '../../../i18n/useI18n'
import { createFormatter } from '../../../lib/format'
import type { Formatter } from '../../../lib/format'
import type { ImportUpload } from '../../../hooks/useImportUpload'
import { ApiError } from '../../../services/api'
import type { ImportDiagnostic, ImportFile, ImportProgress, UnmatchedActivity } from '../../../services/types/training-ops'
import styles from './Imports.module.css'

const ENGLISH = createFormatter('en')

interface FileDialogProps {
  file: ImportFile
  open: boolean
  onClose: () => void
  onShowUnresolved: () => void
}

export function FileDialog({ file, open, onClose, onShowUnresolved }: FileDialogProps) {
  const { t, fmt } = useI18n()
  const footer = (
    <>
      {file.unmatched > 0 && (
        <Button kind="out" onClick={onShowUnresolved}>
          {t('See the unresolved rows')}
        </Button>
      )}
      <Button onClick={onClose}>{t('Close')}</Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={t(file.title)} footer={footer}>
      <div className={styles.tags}>
        <Tag>{t(file.dataset)}</Tag>
        {file.unmatched > 0 && <Tag tone="warn">{t('{0} unmatched rows', file.unmatched)}</Tag>}
      </div>
      <Facts
        items={[
          { label: t('Source file'), value: file.fileName },
          { label: t('Rows read'), value: ENGLISH.integer(file.rowsRead) },
          { label: t('Accepted'), value: ENGLISH.integer(file.accepted) },
          { label: t('Unmatched'), value: file.unmatched },
          { label: t('Second import'), value: t('{0} new, {1} skipped', file.secondImport.added, fmt.integer(file.secondImport.skipped)) },
        ]}
      />
      <p className={styles.mutedParagraph}>{t('Importing the same file again adds nothing: every row is recognised and skipped.')}</p>
    </Modal>
  )
}

function Detail({ label, children }: { label: string; children: string }) {
  return (
    <div>
      <div className={styles.detailLabel}>{label}</div>
      <div>{children}</div>
    </div>
  )
}

function activityFacts(activity: UnmatchedActivity | undefined, t: (key: string, ...values: (string | number)[]) => string, fmt: Formatter) {
  if (activity === undefined) return []
  const course = [activity.courseId, activity.course].filter((part): part is string => part !== null && part !== '').join(' · ')
  return [
    { label: t('Course'), value: course === '' ? t('missing') : course },
    { label: t('Activity date'), value: activity.date === null ? t('missing') : fmt.date(activity.date) },
    { label: t('Hours'), value: activity.hours === null ? t('Hours missing') : fmt.duration(activity.hours) },
    { label: t('Completed'), value: activity.completed ? t('Yes') : t('No') },
  ]
}

export function DiagnosticDialog({ item, open, onClose }: { item: ImportDiagnostic; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Modal open={open} onClose={onClose} title={t(item.type)} width={580} footer={<Button onClick={onClose}>{t('Close')}</Button>}>
      <div className={styles.tags}>
        <Tag tone="warn">{t(item.outcome)}</Tag>
      </div>
      <Facts
        items={[
          { label: t('File'), value: t(item.file) },
          { label: t('Row'), value: item.row ?? t('missing') },
          { label: t('Raw value'), value: t(item.raw, ...(item.rawValues ?? [])) },
          ...activityFacts(item.activity, t, fmt),
        ]}
      />
      <Detail label={t('Rule applied')}>{t(item.rule)}</Detail>
      <Detail label={t('What happens next')}>{t(item.next)}</Detail>
    </Modal>
  )
}

function uploadErrorText(error: unknown, t: (key: string, ...values: (string | number)[]) => string): string {
  if (!(error instanceof ApiError)) return t('The import failed. Nothing was imported.')
  if (error.kind === 'invalid') return error.fieldErrors[0]?.message || t('Choose at least one file that is not empty.')
  if (error.kind === 'tooLarge') return t('A file is above the 20 MB limit.')
  if (error.kind === 'tooManyRequests') return t('Too many imports in a short time. Try again in {0} seconds.', error.retryAfterSeconds ?? 0)
  return t('The import could not start. Nothing was imported.')
}

interface UploadDialogProps {
  open: boolean
  hints: readonly string[]
  upload: ImportUpload
  onClose: () => void
}

function UploadForm({ hints, files, onChoose }: { hints: readonly string[]; files: readonly File[]; onChoose: (files: File[]) => void }) {
  const { t } = useI18n()
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <>
      <Dropzone text={t('Drop the files here')} hint={t('CSV or XLSX. Each file is recognised by its columns.')} onDropFiles={onChoose}>
        <input
          ref={inputRef}
          hidden
          type="file"
          multiple
          accept=".csv,.xlsx"
          aria-label={t('Files to import')}
          onChange={(event) => {
            onChoose(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
        <Button kind="out" onClick={() => inputRef.current?.click()}>
          {t('Choose files')}
        </Button>
      </Dropzone>
      {files.length > 0 && (
        <ul className={styles.chosen} aria-label={t('Files to import')}>
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className={styles.chosenFile}>
              <Icon name="file" tone="muted" />
              {file.name}
            </li>
          ))}
        </ul>
      )}
      <ul className={styles.hints}>
        {hints.map((hint) => (
          <li key={hint}>{t(hint)}</li>
        ))}
      </ul>
    </>
  )
}

function UploadProgress({ progress }: { progress: ImportProgress | null }) {
  const { t } = useI18n()
  const total = progress?.filesTotal ?? 0
  const done = progress?.filesProcessed ?? 0
  return (
    <div role="status" className={styles.result}>
      <Progress percent={total > 0 ? (done / total) * 100 : 0} width={320} label={t('Importing files, {0} of {1} done', done, total)} />
    </div>
  )
}

export function UploadDialog({ open, hints, upload, onClose }: UploadDialogProps) {
  const { t } = useI18n()
  const [files, setFiles] = useState<readonly File[]>([])
  const { phase } = upload
  const dismiss = () => {
    setFiles([])
    onClose()
  }
  const close = <Button onClick={dismiss}>{t('Close')}</Button>
  const footers = {
    idle: (
      <>
        <Button kind="out" onClick={dismiss}>
          {t('Cancel')}
        </Button>
        <Button onClick={() => upload.start(files)}>{t('Start import')}</Button>
      </>
    ),
    running: (
      <Button kind="out" onClick={dismiss}>
        {t('Close')}
      </Button>
    ),
    finished: close,
    failed: (
      <>
        <Button kind="out" onClick={dismiss}>
          {t('Cancel')}
        </Button>
        <Button onClick={upload.reset}>{t('Try again')}</Button>
      </>
    ),
  }
  return (
    <Modal open={open} onClose={dismiss} title={t('Import files')} footer={footers[phase]}>
      {phase === 'idle' && <UploadForm hints={hints} files={files} onChoose={setFiles} />}
      {phase === 'running' && <UploadProgress progress={upload.progress} />}
      {phase === 'finished' && (
        <div className={styles.result}>
          <OkMessage>{t('Import finished')}</OkMessage>
          <p className={styles.mutedParagraph}>{t('Nothing new was added: every row was already imported. See Diagnostics for rows that need a look.')}</p>
        </div>
      )}
      {phase === 'failed' && (
        <div role="alert" className={styles.failure}>
          <Icon name="bang" />
          {uploadErrorText(upload.error, t)}
        </div>
      )}
    </Modal>
  )
}
