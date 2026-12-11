import { afterLatency } from './client'

export class DocumentUnavailableError extends Error {
  constructor(name: string) {
    super(`Document not in the snapshot: ${name}`)
    this.name = 'DocumentUnavailableError'
  }
}

export async function downloadDocument(name: string): Promise<void> {
  await afterLatency(null)
  throw new DocumentUnavailableError(name)
}
