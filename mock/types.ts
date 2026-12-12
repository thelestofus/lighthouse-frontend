import type { IncomingHttpHeaders } from 'node:http'

export type MockMethod = 'GET' | 'POST' | 'PUT'

export interface MockRequest {
  method: MockMethod
  url: URL
  params: Record<string, string>
  headers: IncomingHttpHeaders
  body: Buffer
  roles: string[] | null
  correlationId: string
}

export interface MockReply {
  status: number
  body?: unknown
  text?: string
  errors?: { field: string; reason: string }[]
  extensions?: Record<string, unknown>
  headers?: Record<string, string>
}

export interface MockRoute {
  method: MockMethod
  pattern: string
  roles: string[]
  handle: (request: MockRequest) => MockReply | Promise<MockReply>
}
