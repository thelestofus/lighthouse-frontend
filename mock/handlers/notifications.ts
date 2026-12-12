import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { MockReply, MockRequest, MockRoute } from '../types.ts'

const SAMPLES = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'samples', 'notifications')
const ROLES = ['employee', 'manager', 'training', 'finance']
const MAX_SIZE = 100

interface Notification {
  id: string
  readAt: string | null
}

function load(role: string): Notification[] {
  const sample: { items: Notification[] } = JSON.parse(fs.readFileSync(path.join(SAMPLES, `${role}.json`), 'utf8'))
  return sample.items
}

function listOf(items: Notification[], request: MockRequest): MockReply {
  const unreadOnly = request.url.searchParams.get('unreadOnly') === 'true'
  const size = Math.min(Math.max(Number(request.url.searchParams.get('size') ?? 20), 1), MAX_SIZE)
  const index = Math.max(Number(request.url.searchParams.get('page') ?? 0), 0)
  const matching = items.filter((item) => !unreadOnly || item.readAt === null)
  return { status: 200, body: { items: matching.slice(index * size, (index + 1) * size), page: index, size, totalItems: matching.length, totalPages: Math.ceil(matching.length / size) } }
}

function markRead(items: Notification[], request: MockRequest): MockReply {
  const found = items.find((item) => item.id === request.params.id)
  if (!found) return { status: 404, body: 'Notification not found.' }
  found.readAt ??= new Date().toISOString()
  return { status: 200, body: found }
}

function routesOf(role: string): MockRoute[] {
  const items = load(role)
  return [
    { method: 'GET', pattern: '/api/learning/notifications', roles: [role], handle: (request) => listOf(items, request) },
    { method: 'POST', pattern: '/api/learning/notifications/:id/read', roles: [role], handle: (request) => markRead(items, request) },
  ]
}

export function createNotificationRoutes(): MockRoute[] {
  return ROLES.flatMap(routesOf)
}

export const notificationRoutes: MockRoute[] = createNotificationRoutes()
