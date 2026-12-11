import { useCallback, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '../components/Toast/Toast'
import { useI18n } from '../i18n/useI18n'
import { downloadDocument } from '../services/documents'

export interface DocumentDownload {
  download: (name: string) => void
  notice: ReactNode
}

export function useDocumentDownload(): DocumentDownload {
  const { t } = useI18n()
  const [missing, setMissing] = useState(false)
  const download = useCallback((name: string) => {
    downloadDocument(name).catch(() => setMissing(true))
  }, [])
  const notice = (
    <Toast open={missing} dismissible autoHideMs={6000} onClose={() => setMissing(false)}>
      {t('This file is not in the demo data, so it cannot be downloaded.')}
    </Toast>
  )
  return { download, notice }
}
