export const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024

const ALLOWED_TYPES: readonly string[] = ['application/pdf', 'image/png', 'image/jpeg']

export type EvidenceFileProblem = 'tooLarge' | 'wrongType' | 'empty'

export const EVIDENCE_ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg'

export function evidenceFileProblem(file: File): EvidenceFileProblem | null {
  if (file.size === 0) return 'empty'
  if (file.size > MAX_EVIDENCE_BYTES) return 'tooLarge'
  return ALLOWED_TYPES.includes(file.type) ? null : 'wrongType'
}
