import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { handlerRoutes } from './handlers/index.ts'
import type { MockMethod, MockReply, MockRoute } from './types.ts'

interface RouteSpec {
  path: string
  roles: string[]
}

interface Route {
  key: string
  roles: string[]
}

export interface MockOptions {
  latencyMs?: number
  failPaths?: string[]
  requireToken?: boolean
  routes?: MockRoute[]
}

const METHODS: readonly MockMethod[] = ['GET', 'POST', 'PUT']

function isMethod(value: string | undefined): value is MockMethod {
  return value !== undefined && (METHODS as readonly string[]).includes(value)
}

function matchPattern(pattern: string, pathname: string): Record<string, string> | null {
  const expected = pattern.split('/')
  const actual = pathname.split('/')
  if (expected.length !== actual.length) return null
  const params: Record<string, string> = {}
  for (let index = 0; index < expected.length; index++) {
    const part = expected[index]
    if (part.startsWith(':')) params[part.slice(1)] = decodeURIComponent(actual[index])
    else if (part !== actual[index]) return null
  }
  return params
}

function readBody(request: http.IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    request.on('data', (chunk: Buffer) => chunks.push(chunk))
    request.on('end', () => resolve(Buffer.concat(chunks)))
    request.on('error', reject)
  })
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ROUTES_FILE = path.join(ROOT, 'src', 'services', 'data-routes.json')
const FIXTURES_DIR = path.join(ROOT, 'src', 'services', 'fixtures')
const LIGHTHOUSE_ROLES = ['employee', 'manager', 'training', 'finance', 'admin']

function loadRoutes(): Map<string, Route> {
  const specs: Record<string, RouteSpec> = JSON.parse(fs.readFileSync(ROUTES_FILE, 'utf8'))
  return new Map(Object.entries(specs).map(([key, spec]) => [spec.path, { key, roles: spec.roles }]))
}

function headerValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function sendJson(response: http.ServerResponse, status: number, body: unknown, contentType = 'application/json'): void {
  response.writeHead(status, { 'Content-Type': `${contentType}; charset=utf-8`, 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

function sendProblem(response: http.ServerResponse, status: number, title: string, detail: string, instance: string, correlationId: string, headers: Record<string, string> = {}, errors?: MockReply['errors'], extensions: MockReply['extensions'] = {}): void {
  for (const [name, value] of Object.entries(headers)) response.setHeader(name, value)
  sendJson(response, status, { type: `https://lighthouse.local/problems/${title.toLowerCase().replace(/\s+/g, '-')}`, title, status, detail, instance, correlationId, ...(errors ? { errors } : {}), ...extensions }, 'application/problem+json')
}

function tokenRoles(authorization: string): string[] | null {
  const match = /^Bearer\s+([\w-]+)\.([\w-]+)\.([\w-]*)$/.exec(authorization)
  if (!match) return null
  try {
    const payload: unknown = JSON.parse(Buffer.from(match[2], 'base64url').toString('utf8'))
    if (typeof payload !== 'object' || payload === null || !('realm_access' in payload)) return []
    const access = payload.realm_access
    if (typeof access !== 'object' || access === null || !('roles' in access) || !Array.isArray(access.roles)) return []
    return access.roles.filter((role: unknown): role is string => typeof role === 'string' && LIGHTHOUSE_ROLES.includes(role))
  } catch {
    return null
  }
}

function wait(ms: number): Promise<void> {
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve()
}

export function createMockServer(options: MockOptions = {}): http.Server {
  const routes = loadRoutes()
  const { latencyMs = 0, failPaths = [], requireToken = false } = options

  return http.createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://mock.local')
    const correlationId = headerValue(request.headers['x-correlation-id']) ?? randomUUID()
    response.setHeader('X-Correlation-Id', correlationId)

    if (url.pathname === '/health') {
      sendJson(response, 200, { status: 'ok', routes: routes.size })
      return
    }

    const method = request.method
    const custom = (options.routes ?? handlerRoutes)
      .map((candidate) => ({ candidate, params: matchPattern(candidate.pattern, url.pathname) }))
      .filter((match) => match.params !== null)
      .sort((left, right) => Object.keys(left.params ?? {}).length - Object.keys(right.params ?? {}).length)
    const route = routes.get(url.pathname)
    if (!route && custom.length === 0) {
      sendProblem(response, 404, 'Not Found', 'No mock data for this path.', url.pathname, correlationId)
      return
    }
    const handler = custom.find((match) => match.candidate.method === method)
    if (!handler && (method !== 'GET' || !route)) {
      const allowed = [...new Set([...custom.map((match) => match.candidate.method), ...(route ? ['GET'] : [])])].join(', ')
      sendProblem(response, 405, 'Method Not Allowed', 'This method is not available on this path.', url.pathname, correlationId, { Allow: allowed })
      return
    }

    const allowedRoles = handler ? handler.candidate.roles : (route?.roles ?? [])
    const authorization = headerValue(request.headers.authorization)
    let roles: string[] | null = null
    if (authorization !== undefined) {
      roles = tokenRoles(authorization)
      if (roles === null) {
        sendProblem(response, 401, 'Unauthorized', 'The bearer token is malformed.', url.pathname, correlationId)
        return
      }
      if (roles.length !== 1 || !allowedRoles.includes(roles[0])) {
        sendProblem(response, 403, 'Forbidden', 'This operation is not available for the current role.', url.pathname, correlationId)
        return
      }
    } else if (requireToken) {
      sendProblem(response, 401, 'Unauthorized', 'A bearer token is required.', url.pathname, correlationId)
      return
    }

    if (failPaths.some((fragment) => url.pathname.includes(fragment))) {
      sendProblem(response, 503, 'Service Unavailable', 'The mock API was asked to fail this path.', url.pathname, correlationId, { 'Retry-After': '5' })
      return
    }

    if (handler && isMethod(method)) {
      const matched = handler
      void readBody(request)
        .then(async (body) => {
          await wait(latencyMs)
          const reply: MockReply = await matched.candidate.handle({ method, url, params: matched.params ?? {}, headers: request.headers, body, roles, correlationId })
          for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value)
          if (reply.status >= 400 && typeof reply.body === 'string') {
            sendProblem(response, reply.status, http.STATUS_CODES[reply.status] ?? 'Error', reply.body, url.pathname, correlationId, {}, reply.errors, reply.extensions)
            return
          }
          if (reply.text !== undefined) {
            response.writeHead(reply.status)
            response.end(reply.text)
            return
          }
          if (reply.body === undefined) {
            response.writeHead(reply.status)
            response.end()
            return
          }
          sendJson(response, reply.status, reply.body)
        })
        .catch(() => sendProblem(response, 500, 'Internal Server Error', 'The mock handler failed.', url.pathname, correlationId))
      return
    }

    if (!route) return

    void wait(latencyMs).then(() => {
      fs.readFile(path.join(FIXTURES_DIR, `${route.key}.json`), 'utf8', (error, text) => {
        if (error) {
          sendProblem(response, 500, 'Internal Server Error', 'The mock data file could not be read.', url.pathname, correlationId)
          return
        }
        response.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
        response.end(text)
      })
    })
  })
}

function optionsFromEnv(env: NodeJS.ProcessEnv): MockOptions {
  const latency = Number(env.MOCK_LATENCY_MS ?? 0)
  return {
    latencyMs: Number.isFinite(latency) && latency > 0 ? Math.min(latency, 10_000) : 0,
    failPaths: (env.MOCK_FAIL ?? '').split(',').map((part) => part.trim()).filter(Boolean),
    requireToken: env.MOCK_REQUIRE_TOKEN === '1',
  }
}

if (import.meta.main) {
  const port = Number(process.env.MOCK_PORT ?? 8090)
  const options = optionsFromEnv(process.env)
  createMockServer(options).listen(port, '127.0.0.1', () => {
    console.log(`Lighthouse mock API on http://127.0.0.1:${port} (${loadRoutes().size} routes, latency ${options.latencyMs} ms)`)
  })
}
