import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { getConversationTurns, listConversations } from './assistant-conversations'

const fetchMock = vi.fn<typeof fetch>()

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
}

const answer = { investigationId: 'i', mode: 'deterministic', answer: 'Line one.', evidence: [], dataAsOf: null }

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
})

describe('assistant conversations', () => {
  it('lists the first page newest first with the time of the last update', async () => {
    fetchMock.mockResolvedValue(
      json({
        items: [
          { id: 'a', title: 'Older', createdAt: '2026-12-01T09:00:00Z', updatedAt: '2026-12-01T09:30:00Z' },
          { id: 'b', title: 'Newer', createdAt: '2026-12-05T09:00:00Z', updatedAt: '2026-12-06T10:00:00Z' },
        ],
        page: 0,
        size: 20,
        totalItems: 2,
        totalPages: 1,
      }),
    )
    expect(await listConversations()).toEqual([
      { id: 'b', title: 'Newer', updatedAt: '2026-12-06T10:00:00Z' },
      { id: 'a', title: 'Older', updatedAt: '2026-12-01T09:30:00Z' },
    ])
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/assistant/conversations?page=0&size=20')
  })

  it('loads the turns of a conversation as replies', async () => {
    fetchMock.mockResolvedValue(json({ id: 'a', title: 'T', createdAt: '', updatedAt: '', turns: [{ sequence: 1, question: 'Why?', answer, askedAt: '2026-12-01T09:00:00Z' }] }))
    const turns = await getConversationTurns('a')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/assistant/conversations/a')
    expect(turns).toEqual([{ sequence: 1, question: 'Why?', reply: { paragraphs: ['Line one.'], evidence: [], dataAsOf: null, reminder: null, decisions: [], followUps: [] } }])
  })
})
