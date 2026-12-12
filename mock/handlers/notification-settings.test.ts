import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'
import { notificationSettingsRoutes } from './notification-settings'

let server: Server | null = null

async function start(): Promise<string> {
  server = createMockServer({ routes: notificationSettingsRoutes })
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

const PATH = '/api/learning/notification-settings'

describe('notification settings handlers', () => {
  it('changes the frequency, records who changed it and resets it', async () => {
    const base = await start()
    const put = await fetch(`${base}${PATH}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transitionFrequency: 'DAILY' }) })
    expect(await put.json()).toMatchObject({ transitionFrequency: 'DAILY', changedBy: 'training.demo', defaultTransitionFrequency: 'IMMEDIATE' })
    const reset = await fetch(`${base}${PATH}/reset`, { method: 'POST' })
    expect(await reset.json()).toMatchObject({ transitionFrequency: 'IMMEDIATE' })
    expect(((await (await fetch(`${base}${PATH}`)).json()) as { transitionFrequency: string }).transitionFrequency).toBe('IMMEDIATE')
  })

  it('rejects an unknown frequency', async () => {
    const base = await start()
    const put = await fetch(`${base}${PATH}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transitionFrequency: 'HOURLY' }) })
    expect(put.status).toBe(400)
  })
})
