import { describe, expect, it } from 'vitest'
import { csvBlob, toCsv } from './csv'

describe('toCsv', () => {
  it('writes a header row and CRLF line breaks', () => {
    expect(toCsv(['A', 'B'], [['1', '2']])).toBe('A,B\r\n1,2\r\n')
  })

  it('quotes fields with commas, quotes and line breaks and doubles the quotes', () => {
    expect(toCsv(['A'], [['x, y'], ['say "hi"'], ['two\nlines'], ['plain']])).toBe('A\r\n"x, y"\r\n"say ""hi"""\r\n"two\nlines"\r\nplain\r\n')
  })

  it('keeps accents and builds a UTF-8 text/csv blob', async () => {
    const blob = csvBlob(toCsv(['Nome'], [['José']]))
    expect(blob.type).toBe('text/csv;charset=utf-8')
    expect(await blob.text()).toBe('Nome\r\nJosé\r\n')
  })
})
