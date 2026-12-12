import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const FIXTURES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'services', 'fixtures')
const READERS = ['employee', 'manager', 'training']
const WRITERS = ['training']
const DEFAULT_SIZE = 20
const MAX_SIZE = 100
const ID_PATTERN = /^[A-Za-z0-9._-]{1,40}$/

export interface MockCourse {
  id: string
  title: string
  provider: string | null
  providerContentId: string | null
  category: string | null
  durationHours: number | null
  costEur: number
  active: boolean
  url: string | null
  version: number
}

interface FixtureCourse {
  id: string
  title: string
  provider: string
  category: string
  durationHours: number | null
  costEur: number
  active?: boolean
  providerContentId?: string
}

interface FieldError {
  field: string
  reason: string
}

function readCourses(file: string): FixtureCourse[] {
  return (JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8')) as { courses: FixtureCourse[] }).courses
}

function urlOf(provider: string, contentId: string): string {
  return `https://learning.example.invalid/${provider.toLowerCase()}/${contentId}`
}

export function seedCourses(): MockCourse[] {
  const details = new Map(readCourses('training/catalogue-admin.json').map((course) => [course.id, course]))
  const seeded = readCourses('employee/catalogue.json').map((course): MockCourse => {
    const detail = details.get(course.id)
    const contentId = detail?.providerContentId ?? null
    return {
      id: course.id,
      title: course.title,
      provider: course.provider,
      providerContentId: contentId,
      category: course.category,
      durationHours: course.durationHours,
      costEur: course.costEur,
      active: detail?.active ?? true,
      url: contentId === null ? null : urlOf(course.provider, contentId),
      version: 0,
    }
  })
  const paid: MockCourse = {
    id: 'DEMO-PAID-01',
    title: 'Advanced Risk Management Certification',
    provider: 'External Academy',
    providerContentId: 'EXT-RISK-01',
    category: 'KLx_Ext',
    durationHours: 16,
    costEur: 1200,
    active: true,
    url: 'https://learning.example.invalid/risk',
    version: 0,
  }
  return [...seeded, paid]
}

export const sharedCourses: MockCourse[] = seedCourses()

function problem(status: number, detail: string, errors?: FieldError[]): MockReply {
  return { status, body: detail, errors }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function optional(value: unknown): string | null {
  return text(value) === '' ? null : text(value)
}

function parseJson(request: MockRequest): Record<string, unknown> | null {
  try {
    const body: unknown = JSON.parse(request.body.toString('utf8'))
    return typeof body === 'object' && body !== null && !Array.isArray(body) ? { ...body } : null
  } catch {
    return null
  }
}

function tooLong(field: string, value: unknown, max: number): FieldError[] {
  return text(value).length > max ? [{ field, reason: `size must be between 0 and ${max}` }] : []
}

function decimalProblems(field: string, value: unknown, required: boolean, digits: number, fraction: number): FieldError[] {
  if (value === null || value === undefined) return required ? [{ field, reason: 'must not be null' }] : []
  if (typeof value !== 'number' || value < 0) return [{ field, reason: 'must be greater than or equal to 0' }]
  const [whole, decimals = ''] = String(value).split('.')
  return whole.length > digits || decimals.length > fraction ? [{ field, reason: `numeric value out of bounds (<${digits} digits>.<${fraction} digits> expected)` }] : []
}

function validate(body: Record<string, unknown>): FieldError[] {
  const incomplete = body.active === true && (text(body.provider) === '' || text(body.externalUrl) === '')
  return [
    ...(text(body.title) === '' ? [{ field: 'title', reason: 'must not be blank' }] : []),
    ...tooLong('title', body.title, 300),
    ...tooLong('provider', body.provider, 100),
    ...tooLong('providerContentId', body.providerContentId, 200),
    ...tooLong('category', body.category, 100),
    ...tooLong('externalUrl', body.externalUrl, 2000),
    ...(body.courseId && !ID_PATTERN.test(text(body.courseId)) ? [{ field: 'courseId', reason: 'must match "[A-Za-z0-9._-]{1,40}"' }] : []),
    ...decimalProblems('durationHours', body.durationHours, false, 6, 6),
    ...decimalProblems('costEur', body.costEur, true, 10, 2),
    ...(incomplete ? [{ field: 'completeWhenActive', reason: 'An active course requires a provider and an external URL' }] : []),
  ]
}

function applied(course: MockCourse, body: Record<string, unknown>): MockCourse {
  return {
    ...course,
    title: text(body.title),
    provider: optional(body.provider),
    providerContentId: optional(body.providerContentId),
    category: optional(body.category),
    durationHours: typeof body.durationHours === 'number' ? body.durationHours : null,
    costEur: Number(body.costEur),
    active: body.active === true,
    url: optional(body.externalUrl),
    version: course.version + 1,
  }
}

function numberParam(request: MockRequest, name: string, fallback: number): number {
  const raw = request.url.searchParams.get(name)
  return raw === null ? fallback : Number(raw)
}

function matches(course: MockCourse, request: MockRequest): boolean {
  const query = (request.url.searchParams.get('q') ?? '').trim().toLowerCase()
  const provider = (request.url.searchParams.get('provider') ?? '').trim().toLowerCase()
  const active = request.url.searchParams.get('active')
  const haystack = [course.title, course.id, course.providerContentId ?? ''].join('\n').toLowerCase()
  return haystack.includes(query) && (provider === '' || (course.provider ?? '').toLowerCase() === provider) && (active === null || String(course.active) === active)
}

function compare(a: MockCourse, b: MockCourse): number {
  return a.title.localeCompare(b.title, 'en') || a.id.localeCompare(b.id)
}

export function listCourses(courses: MockCourse[], request: MockRequest): MockReply {
  const page = numberParam(request, 'page', 0)
  const size = numberParam(request, 'size', DEFAULT_SIZE)
  const tooBig = (request.url.searchParams.get('q') ?? '').length > 100 || (request.url.searchParams.get('provider') ?? '').length > 50
  if (!Number.isInteger(page) || page < 0 || !Number.isInteger(size) || size < 1 || size > MAX_SIZE || tooBig) return problem(400, 'The request is invalid.')
  const found = courses.filter((course) => matches(course, request)).sort(compare)
  const items = found.slice(page * size, page * size + size)
  return { status: 200, body: { items, page, size, totalItems: found.length, totalPages: Math.ceil(found.length / size) } }
}

export function createCatalogueRoutes(courses: MockCourse[] = sharedCourses): MockRoute[] {
  const find = (id: string) => courses.find((course) => course.id === id)
  const replace = (updated: MockCourse) => courses.splice(courses.findIndex((course) => course.id === updated.id), 1, updated)

  const create = (request: MockRequest): MockReply => {
    const body = parseJson(request)
    const errors = body ? validate(body) : [{ field: 'body', reason: 'is required' }]
    if (!body || errors.length > 0) return problem(400, 'The request is invalid.', errors)
    const id = text(body.courseId)
    if (id === '') return problem(400, 'The course id is required.')
    if (find(id)) return problem(409, 'A course with this id already exists.')
    const created = applied({ id, title: '', provider: null, providerContentId: null, category: null, durationHours: null, costEur: 0, active: false, url: null, version: -1 }, body)
    courses.push(created)
    return { status: 201, body: created }
  }

  const update = (request: MockRequest): MockReply => {
    const body = parseJson(request)
    const errors = body ? validate(body) : [{ field: 'body', reason: 'is required' }]
    if (!body || errors.length > 0) return problem(400, 'The request is invalid.', errors)
    const current = find(request.params.courseId)
    if (!current) return problem(404, 'Course not found.')
    if (typeof body.expectedVersion !== 'number') return problem(400, 'The expected version is required.')
    if (body.expectedVersion !== current.version) return problem(409, 'The course changed since it was displayed.')
    const updated = applied(current, body)
    replace(updated)
    return { status: 200, body: updated }
  }

  const deactivate = (request: MockRequest): MockReply => {
    const current = find(request.params.courseId)
    if (!current) return problem(404, 'Course not found.')
    const updated = { ...current, active: false, version: current.version + 1 }
    replace(updated)
    return { status: 200, body: updated }
  }

  return [
    {
      method: 'GET',
      pattern: '/api/learning/catalog/:courseId',
      roles: READERS,
      handle: (request) => {
        const found = find(request.params.courseId)
        return found ? { status: 200, body: found } : problem(404, 'Course not found.')
      },
    },
    { method: 'POST', pattern: '/api/learning/catalog', roles: WRITERS, handle: create },
    { method: 'PUT', pattern: '/api/learning/catalog/:courseId', roles: WRITERS, handle: update },
    { method: 'POST', pattern: '/api/learning/catalog/:courseId/deactivate', roles: WRITERS, handle: deactivate },
  ]
}

export const catalogueRoutes: MockRoute[] = createCatalogueRoutes()
