import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AnswerFeedback } from './AnswerFeedback'

const PATH = '/api/learning/assistant/turns/t-1/feedback'
let reply: () => Response

beforeEach(() => {
  reply = () => new Response(null, { status: 204 })
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(reply())))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function sent() {
  return vi.mocked(fetch).mock.calls.map(([path, init]) => [path, (init as RequestInit).method, JSON.parse(String((init as RequestInit).body))])
}

describe('AnswerFeedback', () => {
  it('rates an answer right', async () => {
    await renderWithProviders(<AnswerFeedback turnId="t-1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Right answer' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Thanks. This helps improve the assistant.')
    expect(screen.getByRole('button', { name: 'Right answer' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('group', { name: 'What went wrong?' })).not.toBeInTheDocument()
    expect(sent()).toEqual([[PATH, 'PUT', { verdict: 'up' }]])
  })

  it('rates an answer wrong and then adds the reason', async () => {
    await renderWithProviders(<AnswerFeedback turnId="t-1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Wrong answer' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Wrong data' }))
    expect(screen.getByRole('button', { name: 'Wrong data' })).toHaveAttribute('aria-pressed', 'true')
    expect(sent()).toEqual([[PATH, 'PUT', { verdict: 'down' }], [PATH, 'PUT', { verdict: 'down', reason: 'wrong_data' }]])
  })

  it('says when the rating was not saved and keeps the previous state', async () => {
    reply = () => new Response(JSON.stringify({ status: 503, title: 'Unavailable' }), { status: 503, headers: { 'Content-Type': 'application/problem+json' } })
    await renderWithProviders(<AnswerFeedback turnId="t-1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Right answer' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('The rating was not saved. Try again.')
    expect(screen.getByRole('button', { name: 'Right answer' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('cannot be sent twice while saving', async () => {
    let finish: (response: Response) => void = () => undefined
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => { finish = resolve })))
    await renderWithProviders(<AnswerFeedback turnId="t-1" />)
    await userEvent.click(screen.getByRole('button', { name: 'Right answer' }))
    expect(screen.getByRole('button', { name: 'Right answer' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Right answer' }))
    expect(fetch).toHaveBeenCalledTimes(1)
    finish(new Response(null, { status: 204 }))
    expect(await screen.findByRole('status')).toBeInTheDocument()
  })
})
