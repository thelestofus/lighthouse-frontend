import { useRef } from 'react'
import { Button } from '../../../components/Button/Button'
import { Dropzone } from '../../../components/Files/Dropzone'
import { useI18n } from '../../../i18n/useI18n'
import { EVIDENCE_ACCEPT } from '../../../lib/evidenceFile'
import type { EvidenceFileProblem } from '../../../lib/evidenceFile'
import styles from './EvidenceUpload.module.css'

const FILE_PROBLEM_TEXTS: Record<EvidenceFileProblem, string> = {
  tooLarge: 'The file is larger than 10 MB. Choose a smaller file.',
  wrongType: 'Choose a PDF, PNG or JPEG file.',
  empty: 'The file is empty. Choose another file.',
}

export interface EvidenceUploadProps {
  dropText: string
  onFile: (file: File) => void
  fileProblem: EvidenceFileProblem | null
}

export function EvidenceUpload({ dropText, onFile, fileProblem }: EvidenceUploadProps) {
  const { t } = useI18n()
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <Dropzone text={dropText} onDropFiles={([file]) => file && onFile(file)}>
        <input
          ref={input}
          hidden
          type="file"
          accept={EVIDENCE_ACCEPT}
          aria-label={t('Certificate file')}
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFile(file)
            event.target.value = ''
          }}
        />
        <Button kind="out" onClick={() => input.current?.click()}>
          {t('Choose a file')}
        </Button>
      </Dropzone>
      {fileProblem && (
        <p role="alert" className={styles.failure}>
          {t(FILE_PROBLEM_TEXTS[fileProblem])}
        </p>
      )}
    </>
  )
}
