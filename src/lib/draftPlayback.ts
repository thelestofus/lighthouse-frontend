import { prefersReducedMotion } from '../hooks/motion'
import type { AskDraft } from '../services/ask'

const BUFFER_MS = 450
const MIN_CHARS_PER_MS = 0.065
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null

function advance(text: string, start: number, count: number) {
  let end = Math.min(start + count, text.length)
  if (end === text.length) return end
  const chart = text.lastIndexOf('[[', end - 1)
  if (chart >= 0 && text.indexOf(']]', chart) >= end - 1) end = text.indexOf(']]', chart) + 2
  if (text[text.lastIndexOf('\n', end - 1) + 1] === '|') {
    const newline = text.indexOf('\n', end)
    return newline < 0 ? text.length : newline + 1
  }
  if (!graphemes) return end + (/[\uD800-\uDBFF]/.test(text[end - 1]) ? 1 : 0)
  const last = graphemes.segment(text).containing(end - 1)
  return last ? last.index + last.segment.length : end
}

export function draftPlayback(render: (draft: AskDraft) => void, narrate?: (paragraphs: string[]) => void) {
  const instant = prefersReducedMotion()
  let latest: AskDraft
  let text = ''
  let visible = 0
  let frame: number | undefined
  let previous = 0
  let deadline = 0
  let credit = 0
  let received = false
  let stopped = false

  const paint = (now: number) => {
    frame = undefined
    const elapsed = previous ? Math.max(0, now - previous) : 16
    if (received) {
      narrate?.(latest.paragraphs)
      text = latest.paragraphs.join('\n')
      deadline = now + BUFFER_MS
      received = false
    }
    const remaining = text.length - visible
    const speed = Math.max(MIN_CHARS_PER_MS, remaining / Math.max(1, deadline - now + elapsed))
    credit += elapsed * speed
    const count = instant || now >= deadline ? remaining : Math.floor(credit)
    if (count > 0) {
      visible = advance(text, visible, count)
      credit -= count
      const shown = text.slice(0, visible)
      const charts = latest.charts.filter((chart) => shown.includes('[[chart:' + chart.id + ']]'))
      render({ paragraphs: shown.split('\n'), charts })
    }
    if (visible < text.length) {
      previous = now
      frame = requestAnimationFrame(paint)
    } else {
      previous = 0
      credit = 0
    }
  }

  return {
    push(draft: AskDraft) {
      if (stopped) return
      latest = draft
      received = true
      frame ??= requestAnimationFrame(paint)
    },
    stop() {
      stopped = true
      if (frame !== undefined) cancelAnimationFrame(frame)
    },
  }
}
