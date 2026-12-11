import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useResource } from './useResource'

function Probe({ id, load }: { id: string; load: (id: string) => Promise<string> }) {
  const resource = useResource(() => load(id), `record-${id}`)
  return <p>{`${resource.phase}:${resource.data ?? ''}`}</p>
}

function deferred() {
  let resolve: (value: string) => void = () => undefined
  let reject: (reason: unknown) => void = () => undefined
  const promise = new Promise<string>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('useResource', () => {
  it('never shows the previous record while a new id loads', async () => {
    const first = deferred()
    const second = deferred()
    const load = vi.fn((id: string) => (id === 'a' ? first.promise : second.promise))
    const view = render(<Probe id="a" load={load} />)
    await act(async () => first.resolve('Record A'))
    expect(screen.getByText('ready:Record A')).toBeInTheDocument()
    view.rerender(<Probe id="b" load={load} />)
    expect(screen.queryByText(/Record A/)).toBeNull()
    await act(async () => second.resolve('Record B'))
    expect(screen.getByText('ready:Record B')).toBeInTheDocument()
  })

  it('shows the error state when a new id fails instead of the old record', async () => {
    const first = deferred()
    const second = deferred()
    const load = vi.fn((id: string) => (id === 'a' ? first.promise : second.promise))
    const view = render(<Probe id="a" load={load} />)
    await act(async () => first.resolve('Record A'))
    view.rerender(<Probe id="b" load={load} />)
    await act(async () => second.reject(new Error('down')))
    expect(screen.getByText('error:')).toBeInTheDocument()
  })

  it('keeps the current record on screen while the same id reloads', async () => {
    let count = 0
    const load = vi.fn(() => Promise.resolve(`Version ${++count}`))
    function Reloader() {
      const resource = useResource(load, 'same')
      return (
        <>
          <p>{`${resource.phase}:${resource.data ?? ''}`}</p>
          <button type="button" onClick={resource.reload}>
            reload
          </button>
        </>
      )
    }
    render(<Reloader />)
    expect(await screen.findByText('ready:Version 1')).toBeInTheDocument()
    await act(async () => screen.getByRole('button', { name: 'reload' }).click())
    expect(await screen.findByText('ready:Version 2')).toBeInTheDocument()
  })
})
