import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCatalogue } from './catalogue'
import { getCatalogueAdmin } from './catalogue-admin'
import { activateCourse, deactivateCourse } from './course-admin-actions'
import { getCourseAdminDetail } from './course-admin-detail'
import { getCourseDetail } from './course-detail'
import { getCourseForm, saveCourseForm, serverProblemsOf } from './course-form'
import { ApiError } from './api'

const linkedin = { id: 'C00001', title: 'Alpha', provider: 'LinkedIn', providerContentId: '1', category: 'Strategic', durationHours: null, costEur: 0, active: true, url: 'https://x.invalid/1', version: 0 }
const paid = { id: 'DEMO-PAID-01', title: 'Risk', provider: 'External Academy', providerContentId: 'EXT', category: 'KLx_Ext', durationHours: 16, costEur: 1200, active: true, url: 'https://x.invalid/r', version: 3 }
const inactive = { ...linkedin, id: 'C00002', title: 'Beta', provider: null, category: null, active: false, url: null }

function json(body: unknown, status = 200): Response {
  const type = status < 400 ? 'application/json' : 'application/problem+json'
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': type } })
}

const emptyUsage = { voluntary: 0, recommended: 0, mandatory: 0, requests: 0, paths: [] }
const emptyRecords = { obligations: null, piforCodes: [], importedVoluntary: 0, activity: [] }

let calls: { path: string; init?: RequestInit }[]
let reply: (path: string, init?: RequestInit) => Response

beforeEach(() => {
  calls = []
  reply = (path) => {
    if (path === '/api/compliance/me/obligations') return json({ todo: [], completed: [] })
    if (path.startsWith('/api/learning/assignments/mine?')) return json({ items: [], totalPages: 0 })
    if (path.startsWith('/api/learning/catalog?')) return json({ items: path.includes('active=true') ? [linkedin, paid] : [linkedin, paid, inactive], totalPages: 1 })
    if (path === '/api/learning/catalog/C00001') return json(linkedin)
    return json({ title: 'Not Found', status: 404 }, 404)
  }
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    calls.push({ path, init })
    if (path.endsWith('/usage')) return Promise.resolve(json(emptyUsage))
    if (path.startsWith('/api/compliance/courses/')) return Promise.resolve(json(emptyRecords))
    return Promise.resolve(reply(path, init))
  }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const blankForm = { title: 'New', provider: 'LinkedIn', providerContentId: '', category: '', durationHours: '1', durationMinutes: '30', cost: '12.5', url: 'https://x.invalid/n', active: true, description: '', descriptionOrigin: '' } as const

describe('catalogue in api mode', () => {
  it('lists only active real courses for the employee, including the paid demo course', async () => {
    const catalogue = await getCatalogue()
    expect(calls[0]?.path).toBe('/api/learning/catalog?active=true&page=0&size=100')
    expect(catalogue.courses.map((course) => course.id)).toEqual(['C00001', 'DEMO-PAID-01'])
    expect(catalogue.courses[1]).toMatchObject({ provider: 'External Academy', costEur: 1200, durationHours: 16 })
    expect(catalogue.providers).toEqual(['External Academy', 'LinkedIn'])
    expect(catalogue.suggestions).toEqual([])
  })

  it('opens a course and reports an unknown one as missing', async () => {
    expect(await getCourseDetail('C00001')).toMatchObject({ requestable: false, enrolment: 'available', record: null, similar: [], course: { externalUrl: null, status: 'Active' } })
    expect(await getCourseDetail('NOPE')).toBeNull()
  })

  it('keeps the provider link available for a mandatory course with a real URL', async () => {
    const original = reply
    reply = (path) => {
      if (path === '/api/learning/catalog/C00001') return json({ ...linkedin, url: 'https://www.linkedin.com/learning/course-one' })
      if (path === '/api/compliance/me/obligations') return json({ todo: [{ id: 'C00001', state: 'At Risk', due: '2026-12-15' }], completed: [] })
      return original(path)
    }
    expect(await getCourseDetail('C00001')).toMatchObject({
      requestable: false, course: { externalUrl: 'https://www.linkedin.com/learning/course-one', obligation: { state: 'At Risk', due: '2026-12-15' } },
    })
  })

  it('lists every course for training with empty text for missing provider and category', async () => {
    const admin = await getCatalogueAdmin()
    expect(admin.total).toBe(3)
    expect(admin.activeCount).toBe(2)
    expect(admin.providers).toEqual(['External Academy', 'LinkedIn'])
    expect(admin.courses[2]).toMatchObject({ provider: '', category: '', active: false, line: null })
    expect(admin.nextCourseId).toBe('C00003')
  })

  it('opens the admin detail without invented records', async () => {
    const detail = await getCourseAdminDetail('C00001')
    expect(detail).toMatchObject({ obligations: null, usage: { ...emptyUsage, piforCodes: [] }, activity: [], description: null, history: [], course: { line: null }, url: 'https://x.invalid/1', version: 0 })
    expect(await getCourseAdminDetail('NOPE')).toBeNull()
  })

  it('creates a course with the next id and the parsed duration', async () => {
    const form = await getCourseForm(null)
    reply = () => json(linkedin, 201)
    await saveCourseForm(form ?? (() => { throw new Error('no form') })(), blankForm)
    const post = calls.at(-1)
    expect(post?.init?.method).toBe('POST')
    expect(post?.path).toBe('/api/learning/catalog')
    expect(JSON.parse(String(post?.init?.body))).toEqual({
      courseId: 'C00003', title: 'New', description: null, provider: 'LinkedIn', providerContentId: null, category: null, durationHours: 1.5, costEur: 12.5, active: true, externalUrl: 'https://x.invalid/n', expectedVersion: null,
    })
  })

  it('keeps a paid course on the request flow and a voluntary enrolment as enrolled', async () => {
    const original = reply
    reply = (path) => {
      if (path === '/api/learning/catalog/DEMO-PAID-01') return json(paid)
      if (path.startsWith('/api/learning/assignments/mine?')) return json({ items: [{ courseId: 'C00001', type: 'VOLUNTARY' }], totalPages: 1 })
      return original(path)
    }
    expect(await getCourseDetail('DEMO-PAID-01')).toMatchObject({ requestable: true, enrolment: null })
    expect(await getCourseDetail('C00001')).toMatchObject({ requestable: false, enrolment: 'enrolled' })
  })

  it('sends the description on create and update and loads it back when the edit form reopens', async () => {
    const described = { ...linkedin, description: 'What it covers' }
    const original = reply
    reply = (path) => (path === '/api/learning/catalog/C00001' ? json(described) : original(path))
    const form = await getCourseForm('C00001')
    const add = await getCourseForm(null)
    expect(form?.initial.description).toBe('What it covers')
    const values = { ...blankForm, description: '  Updated text  ' }
    reply = () => json(described)
    await saveCourseForm(form ?? (() => { throw new Error('no form') })(), values)
    expect(JSON.parse(String(calls.at(-1)?.init?.body))).toMatchObject({ description: 'Updated text' })
    await saveCourseForm(add ?? (() => { throw new Error('no form') })(), values)
    expect(calls.at(-1)?.init?.method).toBe('POST')
    expect(JSON.parse(String(calls.at(-1)?.init?.body))).toMatchObject({ description: 'Updated text' })
  })

  it('shows the stored description in the admin detail and keeps it when reactivating', async () => {
    reply = (path) => (path === '/api/learning/catalog/C00001' ? json({ ...linkedin, description: 'Stored', active: false }) : json({ ...linkedin, active: true, version: 2 }))
    const detail = await getCourseAdminDetail('C00001')
    expect(detail?.description).toEqual({ text: 'Stored', status: 'approved', source: 'human' })
    await activateCourse(detail ?? (() => { throw new Error('no detail') })(), 1)
    expect(JSON.parse(String(calls.at(-1)?.init?.body))).toMatchObject({ description: 'Stored', active: true })
  })

  it('updates with the version it read', async () => {
    const form = await getCourseForm('C00001')
    reply = () => json(linkedin)
    await saveCourseForm(form ?? (() => { throw new Error('no form') })(), blankForm)
    const put = calls.at(-1)
    expect(put?.init?.method).toBe('PUT')
    expect(put?.path).toBe('/api/learning/catalog/C00001')
    expect(JSON.parse(String(put?.init?.body))).toMatchObject({ expectedVersion: 0 })
  })

  it('deactivates through the real action and returns the new version', async () => {
    reply = () => json({ ...linkedin, active: false, version: 1 })
    const detail = await getCourseAdminDetail('C00001')
    expect(await deactivateCourse(detail ?? (() => { throw new Error('no detail') })())).toEqual({ active: false, version: 1 })
    expect(calls.at(-1)?.path).toBe('/api/learning/catalog/C00001/deactivate')
  })

  it('maps server field errors to form problems', async () => {
    const form = await getCourseForm(null)
    reply = () => json({ status: 400, errors: [{ field: 'costEur', reason: 'x' }, { field: 'completeWhenActive', reason: 'y' }, { field: 'unknown', reason: 'z' }] }, 400)
    const error = await saveCourseForm(form ?? (() => { throw new Error('no form') })(), blankForm).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(ApiError)
    expect(serverProblemsOf(error)).toEqual(['cost', 'prov', 'url'])
    expect(serverProblemsOf(new Error('x'))).toEqual([])
  })
})
