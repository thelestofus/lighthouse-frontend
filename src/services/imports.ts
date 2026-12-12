import { dataSource, loadData } from './client'
import { fetchImportProgress, fetchImports, uploadImports } from './imports-api'
import type { Lang } from '../i18n/languages'
import type { ImportFile, ImportFileStatus, ImportProgress, ImportsData } from './types/training-ops'

export function getImports(): Promise<ImportsData> {
  return dataSource() === 'api' ? fetchImports() : loadData<ImportsData>('training/imports')
}

export function startImport(files: readonly File[]): Promise<ImportProgress> {
  if (dataSource() === 'api') return uploadImports(files)
  return Promise.resolve({ batchId: '', status: 'COMPLETED', filesTotal: files.length, filesProcessed: files.length })
}

export function getImportProgress(batchId: string): Promise<ImportProgress> {
  return fetchImportProgress(batchId)
}

export function importFileStatus(file: ImportFile): ImportFileStatus {
  return file.unmatched > 0 ? 'Has unmatched rows' : 'All rows accepted'
}

const ENGLISH_SORT_TITLES: Readonly<Record<string, readonly Lang[]>> = {
  Assignments: ['en', 'pt', 'es', 'fr'],
  Requests: ['en', 'pt', 'es', 'fr'],
  Approvals: ['en', 'pt', 'es', 'fr'],
  Movements: ['en', 'pt', 'es', 'fr'],
  'Contract history': ['en', 'fr'],
}

export function importFileSortTitle(file: ImportFile, lang: Lang, translate: (title: string) => string): string {
  const english = ENGLISH_SORT_TITLES[file.title]?.includes(lang) ?? false
  return english ? file.title : translate(file.title)
}
