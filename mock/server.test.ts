import fs from 'node:fs'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from './server'
import type { MockOptions } from './server'

let server: Server | null = null

async function start(options: MockOptions = {}): Promise<string> {
  server = createMockServer(options)
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return `http://127.0.0.1:${port}`
}

function token(roles: string[]): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles: [...roles, 'offline_access'] } })}.signature`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('mock API', () => {
  it('serves every route with the snapshot fixture and echoes the correlation id', async () => {
    const base = await start()
    const routes: Record<string, { path: string }> = JSON.parse(fs.readFileSync('src/services/data-routes.json', 'utf8'))
    for (const [key, route] of Object.entries(routes)) {
      const response = await fetch(base + route.path, { headers: { 'X-Correlation-Id': `id-${key}` } })
      expect(response.status, route.path).toBe(200)
      expect(response.headers.get('x-correlation-id')).toBe(`id-${key}`)
      expect(await response.json()).toEqual(JSON.parse(fs.readFileSync(`src/services/fixtures/${key}.json`, 'utf8')))
    }
  })

  it('answers unknown paths and writes with problem details', async () => {
    const base = await start()
    const missing = await fetch(`${base}/api/learning/unknown`)
    expect(missing.status).toBe(404)
    expect(missing.headers.get('content-type')).toContain('application/problem+json')
    expect(await missing.json()).toMatchObject({ status: 404, instance: '/api/learning/unknown' })
    const write = await fetch(`${base}/api/learning/manager/team`, { method: 'POST' })
    expect(write.status).toBe(405)
  })

  it('applies the role from a bearer token and can require one', async () => {
    const base = await start({ requireToken: true })
    expect((await fetch(`${base}/api/learning/manager/team`)).status).toBe(401)
    expect((await fetch(`${base}/api/learning/manager/team`, { headers: { Authorization: token(['manager']) } })).status).toBe(200)
    const forbidden = await fetch(`${base}/api/learning/manager/team`, { headers: { Authorization: token(['employee']) } })
    expect(forbidden.status).toBe(403)
    expect(await forbidden.json()).toMatchObject({ title: 'Forbidden', status: 403 })
  })

  it('fails the configured paths with a retryable error', async () => {
    const base = await start({ failPaths: ['ifcam-sync'] })
    const response = await fetch(`${base}/api/compliance/ifcam-sync`)
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('5')
  })
})
