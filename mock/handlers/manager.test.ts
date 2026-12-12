import fs from 'node:fs'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { afterEach, describe, expect, it } from 'vitest'
import { createMockServer } from '../server'

let server: Server | null = null

interface Obligation {
  completedOn: string | null
}

interface TeamBody {
  rows: unknown[]
  summary: Record<string, number>
}

interface PersonBody {
  obligations: Obligation[]
}

async function start(): Promise<string> {
  server = createMockServer()
  await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

function token(roles: string[]): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `Bearer ${part({ alg: 'none' })}.${part({ realm_access: { roles } })}.signature`
}

afterEach(async () => {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()))
  server = null
})

describe('manager compliance handlers', () => {
  it('serves the team in the real shape, with only the summary fields the service computes', async () => {
    const base = await start()
    const body = (await (await fetch(`${base}/api/compliance/team`)).json()) as TeamBody
    expect(body.rows).toHaveLength(56)
    expect(Object.keys(body.summary).sort()).toEqual(['obligationsWithoutDuration', 'totalOverdueHours'])
  })

  it('serves the obligations of a direct report with the real enums and no narrative text', async () => {
    const base = await start()
    const body = (await (await fetch(`${base}/api/compliance/team/adriana.esteves.00279`)).json()) as PersonBody
    expect(Object.keys(body)).toEqual(['personId', 'profile', 'headline', 'recoveryPlan', 'obligations'])
    expect(body.obligations).toHaveLength(9)
    expect(body.obligations[0]).toMatchObject({ kind: 'PIFOR', deadlineOrigin: 'ENTRY_PLUS_DAYS', windowDays: 15, state: 'Non-Compliant' })
    expect(body.obligations.find((item) => item.completedOn)).toMatchObject({ state: 'Compliant' })
    expect(body.obligations[0]).not.toHaveProperty('explanation')
  })

  it('answers 404 for anyone who is not a direct report and 403 for another role', async () => {
    const base = await start()
    const missing = await fetch(`${base}/api/compliance/team/someone.else.00001`)
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ status: 404 })
    const forbidden = await fetch(`${base}/api/compliance/team`, { headers: { Authorization: token(['finance']) } })
    expect(forbidden.status).toBe(403)
  })

  it('keeps the real sample shape that the frontend maps', () => {
    const sample = JSON.parse(fs.readFileSync('mock/samples/manager/person.json', 'utf8'))
    expect(Object.keys(sample)).toEqual(['personId', 'profile', 'headline', 'recoveryPlan', 'obligations'])
  })
})
