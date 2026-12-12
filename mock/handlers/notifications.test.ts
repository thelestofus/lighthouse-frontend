import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { mergeByRole } from './index'
import { createNotificationRoutes } from './notifications'

let server: Server | null = null

interface Page {
  items: { id: string; readAt: string | null }[]
  totalItems: number
}

async function start(): Promise<string> {
  server = createMockServer({ routes: mergeByRole(createNotificationRoutes()) })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function tokenFor(role: string): string {
  const payload = Buffer.from(JSON.stringify({ realm_access: { roles: [role] } })).toString('base64url')
  return `Bearer h.${payload}.s`
}

function call(base: string, role: string, path: string, method = 'GET'): Promise<Response> {
  return fetch(`${base}${path}`, { method, headers: { Authorization: tokenFor(role) } })
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('notification handlers', () => {
  it('lists the notifications of the role of the token', async () => {
    const base = await start()
    const employee = (await (await call(base, 'employee', '/api/learning/notifications')).json()) as Page
    const finance = (await (await call(base, 'finance', '/api/learning/notifications')).json()) as Page
    expect(employee.totalItems).toBe(13)
    expect(finance.totalItems).toBe(7)
    expect(employee.items.some((item) => finance.items.some((other) => other.id === item.id))).toBe(false)
  })

  it('marks one as read and filters unread ones', async () => {
    const base = await start()
    const first = ((await (await call(base, 'manager', '/api/learning/notifications')).json()) as Page).items[0]
    const read = await call(base, 'manager', `/api/learning/notifications/${first?.id}/read`, 'POST')
    expect(read.status).toBe(200)
    expect(((await read.json()) as { readAt: string | null }).readAt).not.toBeNull()
    const unread = (await (await call(base, 'manager', '/api/learning/notifications?unreadOnly=true')).json()) as Page
    expect(unread.totalItems).toBe(9)
  })

  it('answers 404 for another role notification and 403 for a wrong role on a path', async () => {
    const base = await start()
    const employeeId = ((await (await call(base, 'employee', '/api/learning/notifications')).json()) as Page).items[0]?.id
    expect((await call(base, 'manager', `/api/learning/notifications/${employeeId}/read`, 'POST')).status).toBe(404)
    expect((await call(base, 'admin', '/api/learning/notifications')).status).toBe(403)
  })
})
