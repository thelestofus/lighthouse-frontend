export interface FieldError {
  field: string
  message: string
}

export type ApiErrorKind =
  | 'invalid'
  | 'unauthorized'
  | 'forbidden'
  | 'notFound'
  | 'conflict'
  | 'tooLarge'
  | 'tooManyRequests'
  | 'server'
  | 'unknown'

export interface ApiErrorDetails {
  status: number
  title: string
  detail: string
  instance: string
  correlationId: string
  fieldErrors: FieldError[]
  retryAfterSeconds: number | null
}

const KIND_BY_STATUS: Readonly<Record<number, ApiErrorKind>> = {
  400: 'invalid',
  401: 'unauthorized',
  403: 'forbidden',
  404: 'notFound',
  409: 'conflict',
  413: 'tooLarge',
  429: 'tooManyRequests',
}

export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail: string
  readonly instance: string
  readonly correlationId: string
  readonly fieldErrors: FieldError[]
  readonly retryAfterSeconds: number | null

  constructor(details: ApiErrorDetails) {
    super(details.title)
    this.name = 'ApiError'
    this.status = details.status
    this.title = details.title
    this.detail = details.detail
    this.instance = details.instance
    this.correlationId = details.correlationId
    this.fieldErrors = details.fieldErrors
    this.retryAfterSeconds = details.retryAfterSeconds
  }

  get kind(): ApiErrorKind {
    if (this.status >= 500) return 'server'
    return KIND_BY_STATUS[this.status] ?? 'unknown'
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function fieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry: unknown) => {
    if (typeof entry !== 'object' || entry === null) return []
    const record: Record<string, unknown> = { ...entry }
    return [{ field: text(record.field), message: text(record.message) || text(record.reason) }]
  })
}

function retryAfter(header: string | null): number | null {
  const seconds = Number(header)
  return header !== null && Number.isFinite(seconds) && seconds >= 0 ? seconds : null
}

async function problemBody(response: Response): Promise<Record<string, unknown>> {
  if (!(response.headers.get('Content-Type') ?? '').includes('application/problem+json')) return {}
  try {
    const body: unknown = await response.json()
    return typeof body === 'object' && body !== null ? { ...body } : {}
  } catch {
    return {}
  }
}

export async function apiErrorFrom(response: Response, fallbackCorrelationId: string): Promise<ApiError> {
  const body = await problemBody(response)
  return new ApiError({
    status: response.status,
    title: text(body.title) || response.statusText,
    detail: text(body.detail),
    instance: text(body.instance),
    correlationId: text(body.correlationId) || response.headers.get('X-Correlation-Id') || fallbackCorrelationId,
    fieldErrors: fieldErrors(body.errors),
    retryAfterSeconds: retryAfter(response.headers.get('Retry-After')),
  })
}
