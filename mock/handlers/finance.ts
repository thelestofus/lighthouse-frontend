import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockRoute } from '../types.ts'
import { createLearningRoutes } from './learning-requests.ts'
import type { LearningRequest, NewRequest, Stage } from './learning-requests.ts'
import { withSteps } from './learning-requests.ts'
import { trainingRequestSeed } from './training-admin.ts'

export type { LearningRequest }

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'finance', 'finance-approvals.json')

interface FixtureRow {
  id: string
  person: string
  businessUnit: string
  course: string
  cost: { amount: number; currency: string }
  reachedFinance: string
  decided: string
}

const WAITING = [
  { id: 'REQ-MOCK0001', person: 'Carla Mendes', course: 'Gestion des risques cyber' },
  { id: 'REQ-MOCK0002', person: 'Rui Duarte', course: 'Pilotage de la conformité' },
]

function instant(day: string): string {
  return `${day}T00:00:00Z`
}

function decided(row: FixtureRow): NewRequest {
  const roles: Stage[] = ['MANAGER', 'TRAINING', 'FINANCE']
  const dates = [row.reachedFinance, row.reachedFinance, row.decided]
  return {
    ...base(row.id, row.person, row.course, row.businessUnit, row.cost.amount),
    state: 'APPROVED',
    stage: null,
    version: 4,
    waitingSince: null,
    closedOn: row.decided,
    decisions: roles.map((role, index) => ({ sequence: index + 1, role, outcome: 'APPROVE', decider: null, comment: null, date: instant(dates[index]) })),
  }
}

function waiting(item: (typeof WAITING)[number], day: string): NewRequest {
  const roles: Stage[] = ['MANAGER', 'TRAINING']
  return {
    ...base(item.id, item.person, item.course, 'AZQORE', 150),
    state: 'PENDING',
    stage: 'FINANCE',
    version: 3,
    waitingSince: instant(day),
    closedOn: null,
    decisions: roles.map((role, index) => ({ sequence: index + 1, role, outcome: 'APPROVE', decider: null, comment: null, date: instant(day) })),
  }
}

function base(id: string, person: string, course: string, businessUnit: string, costEur: number) {
  return {
    id,
    personId: `person-${id}`,
    person,
    businessUnit,
    courseId: `C-${id}`,
    course,
    provider: 'IFCAM',
    durationHours: 2,
    costEur,
    currency: 'EUR',
    paid: true,
    sent: '2026-11-20',
    justification: 'Synthetic professional development request',
    manager: null,
  }
}

export function financeSeed(): LearningRequest[] {
  const rows = (JSON.parse(fs.readFileSync(FIXTURE, 'utf8')) as { rows: FixtureRow[] }).rows
  return [...WAITING.map((item) => waiting(item, '2026-12-10')), ...rows.map(decided)].map(withSteps)
}

export function createFinanceRoutes(): MockRoute[] {
  return createLearningRoutes(financeSeed())
}

export const sharedRequests: LearningRequest[] = [...financeSeed(), ...trainingRequestSeed()]

export const financeRoutes: MockRoute[] = createLearningRoutes(sharedRequests)
