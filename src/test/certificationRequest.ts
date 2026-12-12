import type { ApiLearningRequest, ApiStage } from '../services/types/learning-api'

export function certificationRequest(stage: ApiStage): ApiLearningRequest {
  return {
    id: 'REQ-CERT1',
    personId: 'p1',
    person: 'Adriana Esteves',
    businessUnit: 'LCL',
    courseId: null,
    course: null,
    certificationId: 'CRT-77',
    certificationName: 'Cloud Architect Professional',
    provider: 'Cloud Institute',
    durationHours: null,
    costEur: 450,
    currency: 'EUR',
    paid: true,
    sent: '2026-12-10',
    justification: 'Needed for the new platform role',
    state: 'PENDING',
    stage,
    version: 2,
    waitingSince: '2026-12-11T09:00:00Z',
    closedOn: null,
    manager: 'Adriana Ramos',
    steps: [
      { role: 'MANAGER', status: stage === 'MANAGER' ? 'now' : 'done', actor: null, date: null },
      { role: 'TRAINING', status: stage === 'TRAINING' ? 'now' : stage === 'MANAGER' ? 'locked' : 'done', actor: null, date: null },
      { role: 'FINANCE', status: stage === 'FINANCE' ? 'now' : 'locked', actor: null, date: null },
    ],
    decisions: [],
  }
}

export function approvalsPage(request: ApiLearningRequest, state: string | null) {
  const items = state === 'pending' ? [request] : []
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}
