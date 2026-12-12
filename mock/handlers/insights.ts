import type { MockReply, MockRoute } from '../types.ts'

const ROLES = ['employee', 'manager', 'training', 'finance']
const UNAVAILABLE: MockReply = { status: 503, body: 'AI insights are not available in the mock API.' }

export const insightRoutes: MockRoute[] = [
  { method: 'POST', pattern: '/api/learning/insights/:kind', roles: ROLES, handle: () => UNAVAILABLE },
  { method: 'GET', pattern: '/api/learning/certifications/:id/document-reading', roles: ROLES, handle: () => UNAVAILABLE },
]
