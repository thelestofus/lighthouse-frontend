import { afterEach, describe, expect, it, vi } from 'vitest'
import { draftPlayback } from './draftPlayback'

afterEach(() => vi.useRealTimers())

describe('draft playback', () => {
  it('paces bursts across frames while sending the full text to speech immediately', () => {
    vi.useFakeTimers()
    const text = 'Olá 🌊! '.repeat(16)
    const shown: string[] = []
    const speak = vi.fn()
    const playback = draftPlayback((draft) => shown.push(draft.paragraphs.join('\n')), speak)
    playback.push({ paragraphs: [text], charts: [] })
    vi.advanceTimersToNextFrame()
    expect(speak).toHaveBeenCalledWith([text])
    expect(shown[0].length).toBeLessThan(text.length)
    vi.advanceTimersByTime(500)
    expect(shown.length).toBeGreaterThan(15)
    expect(shown.every((line) => text.startsWith(line) && !/[\uD800-\uDBFF]$/.test(line))).toBe(true)
    expect(shown.at(-1)).toBe(text)
    expect(speak).toHaveBeenCalledOnce()
  })

  it('reveals complete chart markers and drops all pending frames when stopped', () => {
    vi.useFakeTimers()
    const shown: string[] = []
    const playback = draftPlayback((draft) => shown.push(draft.paragraphs.join('\n')))
    playback.push({ paragraphs: ['[[chart:c1]]', 'A longer paragraph.'], charts: [] })
    vi.advanceTimersToNextFrame()
    expect(shown).toEqual(['[[chart:c1]]'])
    playback.stop()
    playback.push({ paragraphs: ['Too late'], charts: [] })
    vi.advanceTimersByTime(600)
    expect(shown).toHaveLength(1)
  })
})
