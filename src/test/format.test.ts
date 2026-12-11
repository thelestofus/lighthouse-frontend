import { describe, expect, it } from 'vitest'
import { createFormatter } from '../lib/format'
import type { Lang } from '../i18n/languages'

const INTEGERS: [Lang, string][] = [
  ['en', '1,989'],
  ['pt', '1.989'],
  ['es', '1.989'],
  ['fr', '1\u00a0989'],
]

const PERCENTS: [Lang, string][] = [
  ['en', '4.18%'],
  ['pt', '4,18%'],
  ['es', '4,18%'],
  ['fr', '4,18\u00a0%'],
]

describe('createFormatter', () => {
  it.each(INTEGERS)('formats integers in %s', (lang, expected) => {
    expect(createFormatter(lang).integer(1989)).toBe(expected)
  })

  it.each(PERCENTS)('formats percents in %s', (lang, expected) => {
    expect(createFormatter(lang).percent(4.18)).toBe(expected)
  })

  it.each(['en', 'pt', 'es', 'fr'] as Lang[])('formats dates in %s', (lang) => {
    expect(createFormatter(lang).date('2026-12-10')).toBe('10/12/2026')
  })

  it.each(['en', 'pt', 'es', 'fr'] as Lang[])('formats durations in %s', (lang) => {
    const fmt = createFormatter(lang)
    expect(fmt.duration(1.6667)).toBe('1 h 40 min')
    expect(fmt.duration(0.25)).toBe('15 min')
  })
})
