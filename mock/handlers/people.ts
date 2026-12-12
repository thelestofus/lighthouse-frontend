import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { complianceRecordOf } from './manager.ts'

const FIXTURE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'training', 'people.json')
const STATES: Record<string, string> = { NON_COMPLIANT: 'Non-Compliant', AT_RISK: 'At Risk', COMPLIANT: 'Compliant', UNRESOLVED: 'Unresolved', NOT_APPLICABLE: 'Not Applicable' }
const DEFAULT_SIZE = 50
const MAX_SIZE = 100

export interface PersonRow {
  id: string
  name: string | null
  businessUnit: string
  state: string
  obligations: number
  nonCompliant: number
  atRisk: number
  compliant: number
}

interface PeopleFile {
  referenceDate: string
  rows: PersonRow[]
}

function readPeople(): PeopleFile {
  return JSON.parse(fs.readFileSync(FIXTURE, 'utf8')) as PeopleFile
}

export function personRowOf(personId: string): PersonRow | null {
  return readPeople().rows.find((row) => row.id === personId) ?? null
}

function bounded(value: string | null, fallback: number, max: number): number {
  const parsed = Number(value ?? fallback)
  return Number.isInteger(parsed) && parsed >= 0 ? Math.min(parsed, max) : fallback
}

function people(request: MockRequest): MockReply {
  const params = request.url.searchParams
  const bu = params.get('bu')
  const state = params.get('state')
  const query = params.get('q')?.toLowerCase() ?? null
  const page = bounded(params.get('page'), 0, Number.MAX_SAFE_INTEGER)
  const size = Math.max(1, bounded(params.get('size'), DEFAULT_SIZE, MAX_SIZE))
  const rows = readPeople().rows.filter(
    (row) => (bu === null || row.businessUnit === bu) && (state === null || row.state === STATES[state]) && (query === null || row.id.toLowerCase().includes(query) || (row.name ?? '').toLowerCase().includes(query)),
  )
  const items = rows.slice(page * size, page * size + size)
  return { status: 200, body: { items, page, size, totalItems: rows.length, totalPages: Math.ceil(rows.length / size) } }
}

function person(request: MockRequest): MockReply {
  const personId = request.params.personId ?? ''
  const file = readPeople()
  const row = personRowOf(personId)
  if (!row) return { status: 404, body: 'Person not found.' }
  const detail = complianceRecordOf(personId) ?? {
    personId,
    profile: { team: null, entryDate: null, manager: null },
    headline: { overdue: 0, dueSoon: { count: 0, inDays: null }, shortestThree: 0, shortestThreeHours: 0 },
    recoveryPlan: [],
    obligations: [],
  }
  return { status: 200, body: { person: row, referenceDate: file.referenceDate, detail } }
}

export const peopleRoutes: MockRoute[] = [
  { method: 'GET', pattern: '/api/compliance/people', roles: ['training'], handle: people },
  { method: 'GET', pattern: '/api/compliance/people/:personId', roles: ['training'], handle: person },
]
