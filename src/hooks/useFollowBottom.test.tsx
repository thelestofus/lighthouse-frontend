import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFollowBottom } from './useFollowBottom'

function Probe({ content, count }: { content: string; count: number }) {
  useFollowBottom(content, count)
  return null
}

const scroll = vi.fn()

function place(scrollY: number, scrollHeight: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: scrollY })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: scrollHeight })
  window.dispatchEvent(new Event('scroll'))
}

beforeEach(() => {
  window.scrollTo = scroll as unknown as typeof window.scrollTo
})

afterEach(() => {
  scroll.mockReset()
})

describe('useFollowBottom', () => {
  it('follows growing content to the real bottom of the page while the reader stays there', () => {
    const view = render(<Probe content="a" count={1} />)
    place(1200, 2000)
    scroll.mockReset()
    Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2300 })
    view.rerender(<Probe content="ab" count={1} />)
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(scroll).toHaveBeenCalledWith({ top: 1500 })
  })

  it('does not move when the page is already at the bottom', () => {
    const view = render(<Probe content="a" count={1} />)
    place(1200, 2000)
    scroll.mockReset()
    view.rerender(<Probe content="ab" count={1} />)
    expect(scroll).not.toHaveBeenCalled()
  })

  it('leaves the reader in place after they scroll up', () => {
    const view = render(<Probe content="a" count={1} />)
    place(200, 2000)
    scroll.mockReset()
    view.rerender(<Probe content="ab" count={1} />)
    expect(scroll).not.toHaveBeenCalled()
  })

  it('goes to the bottom when a new question is added even after scrolling up', () => {
    const view = render(<Probe content="a" count={1} />)
    place(200, 2000)
    scroll.mockReset()
    view.rerender(<Probe content="ab" count={2} />)
    expect(scroll).toHaveBeenCalledWith({ top: 1200 })
  })
})
