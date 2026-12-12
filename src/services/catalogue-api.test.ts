import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getCatalogue } from './catalogue'
import { getCatalogueAdmin } from './catalogue-admin'
import { deactivateCourse } from './course-admin-actions'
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

let calls: { path: string; init?: RequestInit }[]
let reply: (path: string, init?: RequestInit) => Response

beforeEach(() => {
  calls = []
  reply = (path) => {
    if (path.startsWith('/api/learning/catalog?')) return json({ items: path.includes('active=true') ? [linkedin, paid] : [linkedin, paid, inactive], totalPages: 1 })
    if (path === '/api/learning/catalog/C00001') return json(linkedin)
    return json({ title: 'Not Found', status: 404 }, 404)
  }
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', vi.fn((path: string, init?: RequestInit) => {
    calls.push({ path, init })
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
    expect(await getCourseDetail('C00001')).toMatchObject({ requestable: true, record: null, similar: [], course: { externalUrl: 'https://x.invalid/1', status: 'Active' } })
    expect(await getCourseDetail('NOPE')).toBeNull()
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
    expect(detail).toMatchObject({ obligations: null, usage: null, activity: null, description: null, history: [], course: { line: null }, url: 'https://x.invalid/1', version: 0 })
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
      courseId: 'C00003', title: 'New', provider: 'LinkedIn', providerContentId: null, category: null, durationHours: 1.5, costEur: 12.5, active: true, externalUrl: 'https://x.invalid/n', expectedVersion: null,
    })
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
