import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockRoute } from '../types.ts'

const SAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples', 'employee')
const ROLES = ['employee', 'manager', 'training']

function sample(name: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(SAMPLES, name), 'utf8'))
}

function route(pattern: string, name: string): MockRoute {
  return { method: 'GET', pattern, roles: ROLES, handle: () => ({ status: 200, body: sample(name) }) }
}

export const employeeRoutes: MockRoute[] = [
  route('/api/compliance/me/home', 'home.json'),
  route('/api/compliance/me/obligations', 'obligations.json'),
  { method: 'GET', pattern: '/api/compliance/me/platform-activity', roles: ROLES, handle: () => ({ status: 200, body: [] }) },
]
