import { fetchAudit } from './audit-api'
import { dataSource, loadData } from './client'
import type { AuditData } from './types/training-ops'

export function getAudit(): Promise<AuditData> {
  return dataSource() === 'api' ? fetchAudit() : loadData<AuditData>('training/audit')
}
