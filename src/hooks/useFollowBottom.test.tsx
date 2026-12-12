import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFollowBottom } from './useFollowBottom'

function Probe({ content, count }: { content: string; count: number }) {
  const end = useFollowBottom(content, count)
  return <div ref={end} />
}

const scrollIntoView = vi.fn()

function scrollTo(scrollY: number, scrollHeight: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: scrollY })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: scrollHeight })
  window.dispatchEvent(new Event('scroll'))
}

beforeEach(() => {
  Element.prototype.scrollIntoView = scrollIntoView
})

afterEach(() => {
  scrollIntoView.mockReset()
})

describe('useFollowBottom', () => {
  it('follows growing content while the reader stays at the bottom', () => {
    const view = render(<Probe content="a" count={1} />)
    scrollTo(1200, 2000)
    scrollIntoView.mockReset()
    view.rerender(<Probe content="ab" count={1} />)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'end' })
  })

  it('leaves the reader in place after they scroll up', () => {
    const view = render(<Probe content="a" count={1} />)
    scrollTo(200, 2000)
    scrollIntoView.mockReset()
    view.rerender(<Probe content="ab" count={1} />)
    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('goes to the bottom when a new question is added even after scrolling up', () => {
    const view = render(<Probe content="a" count={1} />)
    scrollTo(200, 2000)
    scrollIntoView.mockReset()
    view.rerender(<Probe content="ab" count={2} />)
    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })
})
