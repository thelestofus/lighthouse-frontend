import { fromFixture } from './client'
import type { AuditData } from './types/training-ops'

export function getAudit(): Promise<AuditData> {
  return fromFixture<AuditData>(() => import('./fixtures/training/audit.json') as Promise<{ default: AuditData }>)
}
