import { apiErrorFrom } from './api-error'
import { authGateway } from './auth/gateway'

export { ApiError } from './api-error'
export type { ApiErrorKind, FieldError } from './api-error'

const API_PREFIXES = ['/api/compliance/', '/api/learning/']

export interface ApiRequest extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>
  correlationId?: string
}

function assertApiPath(path: string): void {
  if (!API_PREFIXES.some((prefix) => path.startsWith(prefix))) throw new Error(`Not an API path: ${path}`)
}

function send(path: string, request: ApiRequest, token: string | null, correlationId: string): Promise<Response> {
  const headers: Record<string, string> = { ...request.headers, 'X-Correlation-Id': correlationId }
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(path, { ...request, headers })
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
