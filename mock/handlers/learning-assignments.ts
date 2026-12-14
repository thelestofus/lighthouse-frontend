import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'
import { sharedCourses } from './catalogue.ts'
import type { MockCourse } from './catalogue.ts'

const TEAM_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures', 'manager', 'team.json')

export const EMPLOYEE_ID = 'adriana.esteves.00279'
const EMPLOYEE = 'Adriana Esteves'
const MANAGER_ID = 'manager-adriana-ramos'
const MANAGER = 'Adriana Ramos'
const MAX_PEOPLE = 500
const MAX_ACCEPT = 100

export interface MockAssignment {
  id: string
  personId: string
  person: string
  courseId: string
  course: string
  provider: string | null
  durationHours: number | null
  type: 'MANDATORY' | 'RECOMMENDED'
  assignedByPersonId: string
  assignedBy: string
  assignedDate: string
  targetDate: string | null
  state: 'ASSIGNED' | 'ACCEPTED' | 'DECLINED'
  version: number
}

interface BulkCommand {
  personIds: string[]
  courseId: string
  type: 'MANDATORY' | 'RECOMMENDED'
  targetDate: string | null
}

function seedAssignments(courses: MockCourse[]): MockAssignment[] {
  return ['C00017', 'C00072'].flatMap((courseId, index) => {
    const course = courses.find((candidate) => candidate.id === courseId)
    if (!course) return []
    return [
      {
        id: `ASG-SEED${index + 1}`,
        personId: EMPLOYEE_ID,
        person: EMPLOYEE,
        courseId,
        course: course.title,
        provider: course.provider,
        durationHours: course.durationHours,
        type: 'RECOMMENDED' as const,
        assignedByPersonId: MANAGER_ID,
        assignedBy: MANAGER,
        assignedDate: '2026-12-01',
        targetDate: null,
        state: 'ASSIGNED' as const,
        version: 0,
      },
    ]
  })
}

export function teamNames(): Map<string, string> {
  const team = JSON.parse(fs.readFileSync(TEAM_FILE, 'utf8')) as { rows: { id: string; name: string }[] }
  return new Map(team.rows.map((row) => [row.id, row.name]))
}

function page<T>(items: T[]) {
  return { items, page: 0, size: 100, totalItems: items.length, totalPages: 1 }
}

function problem(status: number, detail: string): MockReply {
  return { status, body: detail }
}

function isType(value: unknown): value is BulkCommand['type'] {
  return value === 'MANDATORY' || value === 'RECOMMENDED'
}

function parseBulk(request: MockRequest): BulkCommand | null {
  try {
    const body = JSON.parse(request.body.toString('utf8')) as { personIds?: unknown; courseId?: unknown; type?: unknown; targetDate?: unknown }
    const { personIds, courseId, type, targetDate } = body
    const validPeople = Array.isArray(personIds) && personIds.length > 0 && personIds.length <= MAX_PEOPLE && personIds.every((id) => typeof id === 'string' && id !== '')
    if (!validPeople || !isType(type) || typeof courseId !== 'string' || courseId.trim() === '') return null
    return { personIds, courseId, type, targetDate: typeof targetDate === 'string' ? targetDate : null }
  } catch {
    return null
  }
}

function parseIds(request: MockRequest): string[] | null {
  try {
    const body = JSON.parse(request.body.toString('utf8')) as { assignmentIds?: unknown }
    const ids = body.assignmentIds
    return Array.isArray(ids) && ids.length > 0 && ids.length <= MAX_ACCEPT && ids.every((id) => typeof id === 'string' && id !== '') ? ids : null
  } catch {
    return null
  }
}

export function createAssignmentRoutes(assignments: MockAssignment[] = seedAssignments(sharedCourses), courses: MockCourse[] = sharedCourses): MockRoute[] {
  const mine = () => assignments.filter((item) => item.personId === EMPLOYEE_ID)

  const bulk = (request: MockRequest): MockReply => {
    const command = parseBulk(request)
    if (!command) return problem(400, 'The assignment is invalid.')
    const today = new Date().toISOString().slice(0, 10)
    if (command.type === 'MANDATORY' && (!command.targetDate || command.targetDate < today)) return problem(400, 'A mandatory assignment requires a target date that is not in the past.')
    const course = courses.find((candidate) => candidate.id === command.courseId && candidate.active)
    if (!course) return problem(409, 'The course does not exist or is not active.')
    const names = teamNames()
    const unknown = command.personIds.filter((id) => !names.has(id))
    if (unknown.length > 0) return problem(403, 'Some people are not direct reports of the current user.')
    const existing = new Set(assignments.filter((item) => item.courseId === course.id && item.type === command.type).map((item) => item.personId))
    const people = [...new Set(command.personIds)]
    const created = people
      .filter((id) => !existing.has(id))
      .map((id): MockAssignment => ({
        id: `ASG-MOCK${String(assignments.length + 1).padStart(4, '0')}`,
        personId: id,
        person: names.get(id) ?? '',
        courseId: course.id,
        course: course.title,
        provider: course.provider,
        durationHours: course.durationHours,
        type: command.type,
        assignedByPersonId: MANAGER_ID,
        assignedBy: MANAGER,
        assignedDate: today,
        targetDate: command.type === 'MANDATORY' ? command.targetDate : null,
        state: 'ASSIGNED',
        version: 0,
      }))
      .map((item) => {
        assignments.push(item)
        return item
      })
    return { status: 201, body: { created, skippedPersonIds: people.filter((id) => existing.has(id)) } }
  }

  const accept = (request: MockRequest): MockReply => {
    const ids = request.params.assignmentId ? [request.params.assignmentId] : parseIds(request)
    if (!ids) return problem(400, 'The assignment ids are invalid.')
    const owned = mine().filter((item) => ids.includes(item.id))
    if (owned.length !== new Set(ids).size) return problem(404, 'Assignment not found.')
    if (owned.some((item) => item.type !== 'RECOMMENDED' || item.state === 'DECLINED')) return problem(409, 'Only open recommendations can be accepted.')
    for (const item of owned) {
      item.state = 'ACCEPTED'
      item.version += 1
    }
    return { status: 200, body: request.params.assignmentId ? owned[0] : owned }
  }

  return [
    { method: 'GET', pattern: '/api/learning/assignments/mine', roles: ['employee'], handle: () => ({ status: 200, body: page(mine()) }) },
    { method: 'GET', pattern: '/api/learning/assignments/team', roles: ['manager'], handle: () => ({ status: 200, body: page(assignments.filter((item) => teamNames().has(item.personId))) }) },
    { method: 'POST', pattern: '/api/learning/assignments/bulk', roles: ['manager'], handle: bulk },
    { method: 'POST', pattern: '/api/learning/assignments/accept', roles: ['employee'], handle: accept },
    { method: 'POST', pattern: '/api/learning/assignments/:assignmentId/accept', roles: ['employee'], handle: accept },
  ]
}

export const sharedAssignments = seedAssignments(sharedCourses)

export const assignmentRoutes: MockRoute[] = createAssignmentRoutes(sharedAssignments)
