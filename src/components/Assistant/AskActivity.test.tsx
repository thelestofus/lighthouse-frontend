import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AskActivityLog } from '../../hooks/useAskAssistant'
import type { AskProgress } from '../../services/types/ask'
import { renderWithProviders } from '../../test/render'
import { AskActivity } from './AskActivity'

const query: AskProgress = { activity: 'run_sql', outcome: 'success', elapsedMs: 1240 }

function log(steps: AskProgress[], durationMs: number | null, startedAt: number | null = null): AskActivityLog {
  return { steps, durationMs, startedAt }
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('AskActivity while running', () => {
  it('counts the real time since the question was sent', async () => {
    vi.useFakeTimers()
    let now = 5_000
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    await renderWithProviders(<AskActivity log={log([], null, 5_000)} phase="running" />)
    expect(screen.getByRole('status')).toHaveTextContent('Looking through your data0.0 s')
    now = 7_340
    await act(async () => {
      vi.advanceTimersByTime(100)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Looking through your data2.3 s')
  })

  it('shows a pending row after the finished steps', async () => {
    await renderWithProviders(<AskActivity log={log([query], null, 0)} phase="running" />)
    const items = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual(['Question sent', 'Query finished1.2 s', 'Working…'])
  })
})

describe('AskActivity when done', () => {
  it('summarises the real duration and the number of steps above a closed list', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<AskActivity log={log([{ activity: 'list_views', outcome: 'success', elapsedMs: 600 }, query, { activity: 'build_chart', outcome: 'success', elapsedMs: 2900 }], 3460)} phase="done" />)
    const summary = screen.getByText('Answered in 3.5 s · 3 steps')
    expect(summary.closest('details')).not.toHaveAttribute('open')
    await user.click(summary)
    expect(summary.closest('details')).toHaveAttribute('open')
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Question sent', 'Sources identified0.6 s', 'Query finished1.2 s', 'Chart built2.9 s'])
  })

  it('uses the singular for one step and no count for none', async () => {
    const { unmount } = await renderWithProviders(<AskActivity log={log([query], 1800)} phase="done" />)
    expect(screen.getByText('Answered in 1.8 s · 1 step')).toBeInTheDocument()
    unmount()
    await renderWithProviders(<AskActivity log={log([], 900)} phase="done" />)
    expect(screen.getByText('Answered in 0.9 s')).toBeInTheDocument()
  })

  it('shows nothing for a stored answer without a measured duration', async () => {
    const { container } = await renderWithProviders(<AskActivity log={log([], null)} phase="done" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('translates the summary', async () => {
    await renderWithProviders(<AskActivity log={log([query, query], 4600)} phase="done" />, { lang: 'pt' })
    expect(screen.getByText('Respondido em 4,6 s · 2 etapas')).toBeInTheDocument()
  })
})
