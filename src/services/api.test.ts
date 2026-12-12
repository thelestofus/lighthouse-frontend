import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const gateway = vi.hoisted(() => ({
  token: vi.fn<() => Promise<string | null>>(),
  renew: vi.fn<() => Promise<string | null>>(),
  login: vi.fn<() => void>(),
}))

vi.mock('./auth/gateway', () => ({ authGateway: gateway }))

import { ApiError, apiFetch, apiJson } from './api'

const fetchMock = vi.fn<typeof fetch>()

function problem(status: number, body: object, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  })
}

function sentHeaders(call: number): Headers {
  return new Headers(fetchMock.mock.calls[call][1]?.headers)
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => null,
    (caught: unknown) => caught,
  )
  if (!(error instanceof ApiError)) throw new Error('Expected ApiError')
  return error
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  gateway.token.mockResolvedValue('token-1')
  gateway.renew.mockResolvedValue('token-2')
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
  fetchMock.mockReset()
})

describe('apiFetch', () => {
  it('sends the bearer token and a fresh correlation id per call', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(Response.json({ ok: true })))
    await apiFetch('/api/compliance/imports')
    await apiFetch('/api/learning/courses')
    expect(sentHeaders(0).get('Authorization')).toBe('Bearer token-1')
    expect(sentHeaders(0).get('X-Correlation-Id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(sentHeaders(1).get('X-Correlation-Id')).not.toBe(sentHeaders(0).get('X-Correlation-Id'))
  })

  it('omits Authorization when there is no token', async () => {
    gateway.token.mockResolvedValue(null)
    fetchMock.mockResolvedValue(Response.json({}))
    await apiFetch('/api/learning/courses')
    expect(sentHeaders(0).has('Authorization')).toBe(false)
  })

  it('rejects paths outside the API prefixes', async () => {
    await expect(apiFetch('/other')).rejects.toThrow('Not an API path')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns parsed JSON', async () => {
    fetchMock.mockResolvedValue(Response.json({ id: 7 }))
    await expect(apiJson('/api/learning/courses/7')).resolves.toEqual({ id: 7 })
  })

  it('parses problem+json into a typed error', async () => {
    fetchMock.mockResolvedValue(
      problem(400, {
        title: 'Bad Request',
        detail: 'Invalid input',
        instance: '/api/compliance/imports',
        correlationId: 'abc',
        errors: [{ field: 'file', message: 'is required' }],
      }),
    )
    const error = await failure(apiFetch('/api/compliance/imports', { method: 'POST' }))
    expect(error).toMatchObject({
      status: 400,
      title: 'Bad Request',
      detail: 'Invalid input',
      instance: '/api/compliance/imports',
      correlationId: 'abc',
      fieldErrors: [{ field: 'file', message: 'is required' }],
      kind: 'invalid',
    })
  })

  it.each([
    [403, 'forbidden'],
    [404, 'notFound'],
    [409, 'conflict'],
    [413, 'tooLarge'],
    [500, 'server'],
  ])('maps status %i to %s', async (status, kind) => {
    fetchMock.mockResolvedValue(problem(status, { title: 'x', correlationId: 'c' }))
    const error = await failure(apiFetch('/api/learning/x'))
    expect(error.kind).toBe(kind)
    expect(gateway.renew).not.toHaveBeenCalled()
  })

  it('exposes Retry-After on 429', async () => {
    fetchMock.mockResolvedValue(problem(429, { title: 'Too Many Requests' }, { 'Retry-After': '12' }))
    const error = await failure(apiFetch('/api/learning/x'))
    expect(error).toMatchObject({ kind: 'tooManyRequests', retryAfterSeconds: 12 })
  })

  it('keeps problem extension members out of the standard fields and reads them typed', async () => {
    const differences = [{ personId: 'p1', courseId: 'C1', expectedDeadline: '2026-12-01', currentDeadline: null }]
    fetchMock.mockResolvedValue(problem(409, { title: 'Conflict', detail: 'changed', correlationId: 'c', errors: [], differences }))
    const error = await failure(apiFetch('/api/learning/x'))
    expect(error.extensions).toEqual({ differences })
    expect(error.extension('differences', Array.isArray)).toEqual(differences)
    expect(error.extension('differences', (value): value is string => typeof value === 'string')).toBeNull()
    expect(error.extension('missing', Array.isArray)).toBeNull()
  })

  it('reads the problem type slug as the error code', async () => {
    fetchMock.mockResolvedValue(problem(409, { type: 'https://lighthouse.local/problems/course-mandatory', title: 'Conflict' }))
    expect((await failure(apiFetch('/api/learning/x'))).problemType).toBe('course-mandatory')
    fetchMock.mockResolvedValue(problem(409, { title: 'Conflict' }))
    expect((await failure(apiFetch('/api/learning/x'))).problemType).toBe('')
  })

  it('has no extensions when the body is not problem+json', async () => {
    fetchMock.mockResolvedValue(new Response('boom', { status: 502 }))
    const error = await failure(apiFetch('/api/learning/x'))
    expect(error.extensions).toEqual({})
  })

  it('falls back to the sent correlation id when the body has none', async () => {
    fetchMock.mockResolvedValue(new Response('boom', { status: 502 }))
    const error = await failure(apiFetch('/api/learning/x', { correlationId: 'mine' }))
    expect(error.correlationId).toBe('mine')
  })

  it('renews the token once on 401 and retries with the same correlation id', async () => {
    fetchMock.mockResolvedValueOnce(problem(401, { title: 'Unauthorized' })).mockResolvedValueOnce(Response.json({ ok: true }))
    await apiFetch('/api/learning/x')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(sentHeaders(1).get('Authorization')).toBe('Bearer token-2')
    expect(sentHeaders(1).get('X-Correlation-Id')).toBe(sentHeaders(0).get('X-Correlation-Id'))
    expect(gateway.login).not.toHaveBeenCalled()
  })

  it('raises the error without login when the retry is still unauthorized', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(problem(401, { title: 'Unauthorized' })))
    const error = await failure(apiFetch('/api/learning/x'))
    expect(error.kind).toBe('unauthorized')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(gateway.login).not.toHaveBeenCalled()
  })

  it('goes to login when renewing fails', async () => {
    gateway.renew.mockResolvedValue(null)
    fetchMock.mockResolvedValue(problem(401, { title: 'Unauthorized' }))
    await failure(apiFetch('/api/learning/x'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(gateway.login).toHaveBeenCalledTimes(1)
  })

  it('fails with a 504 server error when the service does not answer in time', async () => {
    fetchMock.mockImplementation(hangUntilAborted)
    const error = await failure(apiFetch('/api/learning/approvals', { correlationId: 'c-1', timeoutMs: 5 }))
    expect(error.status).toBe(504)
    expect(error.kind).toBe('server')
    expect(error.instance).toBe('/api/learning/approvals')
    expect(error.correlationId).toBe('c-1')
  })

  it('keeps the caller abort as an abort, not a timeout', async () => {
    fetchMock.mockImplementation(hangUntilAborted)
    const controller = new AbortController()
    const pending = apiFetch('/api/learning/approvals', { signal: controller.signal })
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  })
})

function hangUntilAborted(_input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  return new Promise((_resolve, reject) => {
    const abort = () => reject(new DOMException('aborted', 'AbortError'))
    if (init?.signal?.aborted) abort()
    init?.signal?.addEventListener('abort', abort)
  })
}
