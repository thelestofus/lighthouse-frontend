import { fileNameFrom, saveBlob } from '../lib/fileDownload'
import { fetchAcceptanceReport } from './compliance-runs-api'

const FALLBACK_NAME = 'acceptance-report.csv'

export async function downloadAcceptanceReport(): Promise<void> {
  const { blob, contentDisposition } = await fetchAcceptanceReport()
  saveBlob(blob, fileNameFrom(contentDisposition, FALLBACK_NAME))
}
