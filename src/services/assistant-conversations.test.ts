import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth/gateway', () => ({ authGateway: { token: () => Promise.resolve('token'), renew: () => Promise.resolve(null), login: () => undefined } }))

import { getConversationReport, getConversationTurns, listConversations } from './assistant-conversations'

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
    expect(turns).toEqual([{ id: null, sequence: 1, question: 'Why?', askedAt: '2026-12-01T09:00:00Z', reply: { paragraphs: ['Line one.'], evidence: [], dataAsOf: null, reminder: null, decisions: [], followUps: [], charts: [] } }])
  })

  it('finds the turn of a report by its id and keeps its charts', async () => {
    const chart = { id: 'c1', type: 'kpi', title: 'Totals', unit: 'count', x: 'label', y: ['value'], rows: [{ label: 'Overdue', value: 4 }] }
    fetchMock.mockResolvedValue(json({ id: 'a', title: 'Team report', createdAt: '', updatedAt: '', turns: [
      { id: 't1', sequence: 1, question: 'First?', answer, askedAt: '2026-12-01T09:00:00Z' },
      { id: 't2', sequence: 2, question: 'Chart it', answer: { ...answer, answer: '[[chart:c1]]', charts: [chart] }, askedAt: '2026-12-02T09:00:00Z' },
    ] }))
    const report = await getConversationReport('a', 't2')
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/assistant/conversations/a')
    expect(report?.title).toBe('Team report')
    expect(report?.turn).toMatchObject({ id: 't2', sequence: 2, question: 'Chart it', askedAt: '2026-12-02T09:00:00Z' })
    expect(report?.turn.reply.charts).toEqual([{ id: 'c1', type: 'kpi', title: 'Totals', unit: 'count', x: 'label', y: ['value'], series: null, columns: ['label', 'value'], rows: [['Overdue', 4]], truncated: false }])
  })

  it('returns no report when the turn or the conversation does not exist', async () => {
    fetchMock.mockResolvedValueOnce(json({ id: 'a', title: 'T', createdAt: '', updatedAt: '', turns: [{ id: 't1', sequence: 1, question: 'Why?', answer, askedAt: '2026-12-01T09:00:00Z' }] }))
    expect(await getConversationReport('a', 'missing')).toBeNull()
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ title: 'Not found', status: 404 }), { status: 404, headers: { 'Content-Type': 'application/problem+json' } }))
    expect(await getConversationReport('gone', 't1')).toBeNull()
  })

  it('fails the report when the conversation cannot load', async () => {
    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ title: 'Boom', status: 500 }), { status: 500, headers: { 'Content-Type': 'application/problem+json' } }))
    await expect(getConversationReport('a', 't1')).rejects.toMatchObject({ status: 500 })
  })
})
