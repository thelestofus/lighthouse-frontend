import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { importRoutes } from './training-ops-imports.ts'
import { syncRoutes } from './training-ops-sync.ts'
import { scenarioRoutes } from './training-ops-scenarios.ts'
import { pageOf, readSample } from './training-ops-samples.ts'

interface AuditSample {
  referenceDate: string
  entries: unknown[]
}

function audit(request: MockRequest): MockReply {
  const { referenceDate, entries } = readSample<AuditSample>('audit.json')
  const { items, ...page } = pageOf(entries, request.url)
  return { status: 200, body: { referenceDate, entries: items, ...page } }
}

export const trainingOpsRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/audit', roles: ['training'], handle: audit },
  ...importRoutes,
  ...scenarioRoutes,
  ...syncRoutes,
]
