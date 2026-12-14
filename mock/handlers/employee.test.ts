import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { employeeRoutes } from './employee'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: employeeRoutes })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(role: string): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [role] } })}.signature`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('employee Compliance routes', () => {
  it('serves the home and the obligations in the real shape', async () => {
    const base = await start()
    const home: unknown = await (await fetch(`${base}/api/compliance/me/home`, { headers: { Authorization: token('employee') } })).json()
    expect(home).toMatchObject({ overdueCount: 4, deadline: { initialDays: 30 } })
    const obligations = (await (await fetch(`${base}/api/compliance/me/obligations`)).json()) as { todo: unknown[] } & Record<string, unknown>
    expect(Object.keys(obligations)).toEqual(['context', 'summary', 'todo', 'completed', 'evidence'])
    expect(obligations.todo[0]).toMatchObject({ id: 'C00010', origin: 'ENTRY_PLUS_DAYS', windowDays: 15 })
    expect(await (await fetch(`${base}/api/compliance/me/platform-activity`)).json()).toEqual([])
  })

  it('refuses Finance', async () => {
    const base = await start()
    expect((await fetch(`${base}/api/compliance/me/home`, { headers: { Authorization: token('finance') } })).status).toBe(403)
    expect((await fetch(`${base}/api/compliance/me/obligations`, { headers: { Authorization: token('finance') } })).status).toBe(403)
  })
})
