import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { getNotifications, markNotificationRead } from './notifications'
import { notificationFromApi } from './notifications-api'
import type { ApiNotification } from './types/learning-api'

function item(type: string, params: Record<string, string>, readAt: string | null = null): ApiNotification {
  return { id: `id-${type}`, type, params, sourceEventId: 'event', createdAt: '2026-12-12T00:14:48.480871Z', readAt }
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('notificationFromApi', () => {
  it('maps a reminder to a title with its due date and the My training target', () => {
    const mapped = notificationFromApi(item('REMINDER', { dueBy: '2026-12-18', courseIds: 'C1', message: 'm', reminderId: 'r' }))
    expect(mapped).toMatchObject({
      date: '2026-12-12',
      unread: true,
      kind: 'Reminder',
      title: { type: 'template', template: 'Reminder: complete your courses by {0}', values: [{ type: 'date', value: '2026-12-18' }] },
      target: { screen: 'MyTraining', id: null },
      badge: null,
    })
  })

  it('maps requests with the badge of the real state', () => {
    expect(notificationFromApi(item('REQUEST_APPROVED', { requestId: 'REQ-1', courseId: 'C', state: 'APPROVED' }))).toMatchObject({
      kind: 'Request',
      target: { screen: 'RequestDetail', id: 'REQ-1' },
      badge: { state: 'Approved', label: null },
    })
    expect(notificationFromApi(item('REQUEST_IMPLEMENTED', { requestId: 'REQ-1', courseId: 'C', state: 'IMPLEMENTED' })).badge).toEqual({ state: 'Completed', label: 'Implemented' })
    expect(notificationFromApi(item('APPROVAL_PENDING', { requestId: 'REQ-2', courseId: 'C', state: 'PENDING' })).badge).toEqual({ state: 'Pending', label: null })
  })

  it('maps certifications and assignments', () => {
    expect(notificationFromApi(item('CERTIFICATION_EXPIRED', { certificationId: 'CRT-1', state: 'EXPIRED' }))).toMatchObject({
      kind: 'Certificate',
      target: { screen: 'CertificationDetail', id: 'CRT-1' },
      badge: { state: 'Non-Compliant', label: 'Expired' },
    })
    expect(notificationFromApi(item('MANDATORY_ASSIGNED', { assignmentId: 'a', courseId: 'C9', targetDate: '2026-12-30' }))).toMatchObject({
      kind: 'Assignment',
      title: { template: 'Mandatory course {0} assigned, due {1}', values: ['C9', { type: 'date', value: '2026-12-30' }] },
      target: { screen: 'CourseDetail', id: 'C9' },
    })
    expect(notificationFromApi(item('MANDATORY_ASSIGNED', { assignmentId: 'a', courseId: 'C9' })).title).toMatchObject({ template: 'Mandatory course {0} assigned' })
  })

  it('maps the obligation transitions with the course and the deadline', () => {
    const params = { courseId: 'C7', deadline: '2026-12-20', from: 'COMPLIANT', to: 'AT_RISK' }
    expect(notificationFromApi(item('OBLIGATION_AT_RISK', params))).toMatchObject({
      kind: 'Compliance change',
      title: { template: 'Course {0} is at risk, due {1}', values: ['C7', { type: 'date', value: '2026-12-20' }] },
      target: { screen: 'CourseDetail', id: 'C7' },
      badge: { state: 'At Risk', label: null },
    })
    expect(notificationFromApi(item('OBLIGATION_OVERDUE', { ...params, to: 'NON_COMPLIANT' }))).toMatchObject({
      title: { template: 'Course {0} is overdue, it was due {1}', values: ['C7', { type: 'date', value: '2026-12-20' }] },
      badge: { state: 'Non-Compliant', label: null },
    })
    expect(notificationFromApi(item('OBLIGATION_OVERDUE', { courseId: 'C7' })).title).toMatchObject({ template: 'Course {0} is overdue' })
  })

  it('shows a plain notification for an unknown type and marks read ones', () => {
    expect(notificationFromApi(item('SOMETHING_NEW', {}, '2026-12-12T01:00:00Z'))).toMatchObject({ kind: 'Notification', title: { type: 'label', value: 'New notification' }, unread: false, badge: null })
  })
})

describe('getNotifications in api mode', () => {
  it('reads every page of the real endpoint', async () => {
    const page = (index: number) => new Response(JSON.stringify({ items: [item(`REMINDER`, { dueBy: '2026-12-18' })].map((entry) => ({ ...entry, id: `n${index}` })), page: index, size: 100, totalItems: 2, totalPages: 2 }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    fetchMock.mockImplementation((path) => Promise.resolve(page(String(path).includes('page=1') ? 1 : 0)))
    const view = await getNotifications()
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(['/api/learning/notifications?page=0&size=100', '/api/learning/notifications?page=1&size=100'])
    expect(view.items.map((entry) => entry.id)).toEqual(['n0', 'n1'])
    expect(view.initial).toEqual({ filter: 'all', read: [], openModal: null, toast: null })
  })

  it('posts the read mark for one notification', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await markNotificationRead('abc')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/notifications/abc/read')
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST')
  })
})
