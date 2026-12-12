import { ApiError, apiErrorFrom } from './api-error'
import { authGateway } from './auth/gateway'

export { ApiError } from './api-error'
export type { ApiErrorKind, FieldError } from './api-error'

const API_PREFIXES = ['/api/compliance/', '/api/learning/']
export const DEFAULT_TIMEOUT_MS = 20_000
export const UPLOAD_TIMEOUT_MS = 120_000
export const ASSISTANT_TIMEOUT_MS = 300_000

export interface ApiRequest extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>
  correlationId?: string
  timeoutMs?: number
}

function assertApiPath(path: string): void {
  if (!API_PREFIXES.some((prefix) => path.startsWith(prefix))) throw new Error(`Not an API path: ${path}`)
}

export function statusError(status: number, title: string, path: string, correlationId: string): ApiError {
  return new ApiError({
    status,
    title,
    detail: '',
    instance: path,
    correlationId,
    fieldErrors: [],
    retryAfterSeconds: null,
  })
}

export function timedOut(path: string, correlationId: string): ApiError {
  return statusError(504, 'The service did not answer in time', path, correlationId)
}

async function send(path: string, request: ApiRequest, token: string | null, correlationId: string): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...init } = request
  const headers: Record<string, string> = { ...request.headers, 'X-Correlation-Id': correlationId }
  if (token) headers.Authorization = `Bearer ${token}`
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = init.signal ? AbortSignal.any([init.signal, timeout]) : timeout
  try {
    return await fetch(path, { ...init, headers, signal })
  } catch (error) {
    if (timeout.aborted && !init.signal?.aborted) throw timedOut(path, correlationId)
    throw error
  }
}

async function sendRenewingOnce(path: string, request: ApiRequest, correlationId: string): Promise<Response> {
  const first = await send(path, request, await authGateway.token(), correlationId)
  if (first.status !== 401) return first
  const renewed = await authGateway.renew()
  if (!renewed) {
    authGateway.login()
    return first
  }
  return send(path, request, renewed, correlationId)
}

export async function apiFetch(path: string, request: ApiRequest = {}): Promise<Response> {
  assertApiPath(path)
  const correlationId = request.correlationId ?? crypto.randomUUID()
  const response = await sendRenewingOnce(path, request, correlationId)
  if (!response.ok) throw await apiErrorFrom(response, correlationId)
  return response
}

export async function apiJson<T>(path: string, request: ApiRequest = {}): Promise<T> {
  const response = await apiFetch(path, request)
  return response.json()
}
