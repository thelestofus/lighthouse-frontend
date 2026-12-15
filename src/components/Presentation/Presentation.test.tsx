import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import JSZip from 'jszip'
import { describe, expect, it, vi } from 'vitest'
import { createFormatter } from '../../lib/format'
import { fillTemplate } from '../../i18n/translate'
import { replyFromApi } from '../../services/ask'
import { renderWithProviders } from '../../test/render'
import { buildDeck } from './deck'
import { powerpoint } from './powerpoint'
import { Presentation } from './Presentation'

const labels = { fmt: createFormatter('en'), t: (key: string, ...args: (string | number)[]) => fillTemplate(key, args), has: () => false }
const source = {
  question: 'Prepare five slides for the CACIB managers.',
  reply: replyFromApi({
    investigationId: 'demo', mode: 'model', dataAsOf: '2026-12-10',
    answer: [
      '# CACIB review',
      '## Compliance',
      '**Eight** people are compliant.',
      '[[chart:c1]]',
      '## Expiry',
      '| Course | Days left |',
      '| --- | --- |',
      '| Risk & controls | 15 |',
      '## Risks',
      'Renewal pending.',
      '## Next steps',
      '- Confirm the owner.',
      '- Check again in 30 days.',
    ].join('\n'),
    evidence: [{ label: 'Business units', view: 'business_unit_people', rowIds: [], sourceRefs: ['internal.csv'] }],
    charts: [{ id: 'c1', type: 'bar', unit: 'count', title: 'People by state', x: 'state', y: ['people'], rows: [{ state: 'COMPLIANT', people: 8 }, { state: 'AT_RISK', people: 2 }] }],
  }),
}

describe('Presentations', () => {
  it('keeps the cover and four sections, resolves chart markers and preserves evidence', () => {
    const deck = buildDeck(source, labels)
    expect(deck.title).toBe('CACIB review')
    expect(deck.slides.map((s) => s.title)).toEqual(['Compliance', 'Expiry', 'Risks', 'Next steps'])
    expect(deck.slides[0].lines).toEqual(['Eight people are compliant.'])
    expect(deck.slides[0].exhibit?.plot?.values).toEqual([8, 2])
    expect(deck.slides[1].exhibit?.rows).toEqual([['Risk & controls', '15']])
    expect(deck.sources).toEqual(['Business units'])
    expect(deck.date).toBe('Data as of 10/12/2026')
  })

  it('paginates all units, preserves truncation and distinguishes missing data from zero', () => {
    const rows = Array.from({ length: 17 }, (_, i) => ['Unit ' + i, i])
    const chart = { ...source.reply.charts[0], truncated: true, rows }
    const reply = { ...source.reply, paragraphs: ['[[chart:c1]]', '[[chart:c1]]'], charts: [chart] }
    const { slides } = buildDeck({ ...source, reply }, labels)
    expect(slides).toHaveLength(3)
    expect(slides.flatMap((s) => s.exhibit?.rows)).toEqual(rows.map(([label, count]) => [label, String(count)]))
    expect(slides.every((s) => s.note.includes('17 rows') && s.exhibit?.plot?.maximum === 16)).toBe(true)
    const missing = { ...chart, rows: [['A', 0], ['B', null]] }
    const deck = buildDeck({ ...source, reply: { ...reply, charts: [missing] } }, labels)
    expect(deck.slides[0].exhibit?.rows).toEqual([['A', '0'], ['B', '—']])
  })

  it('exports editable text, data, tables and source notes as a PowerPoint', async () => {
    const file = await powerpoint(buildDeck(source, labels), 'executive')
    const zip = await JSZip.loadAsync(file)
    expect(zip.file(/^ppt\/slides\/slide\d+\.xml$/)).toHaveLength(5)
    expect(zip.file(/^ppt\/embeddings\/.*\.xlsx$/)).toHaveLength(1)
    expect(await zip.file('ppt/slides/slide3.xml')?.async('string')).toContain('<a:tbl>')
    expect(await zip.file('ppt/slides/slide3.xml')?.async('string')).toContain('Risk &amp; controls')
    const notes = await zip.file('ppt/notesSlides/notesSlide2.xml')?.async('string')
    expect(notes).toContain('Business units')
    expect(notes).not.toContain('internal.csv')
  })

  it('opens from a reply, navigates with the keyboard, prints and restores focus', async () => {
    const user = userEvent.setup()
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
    await renderWithProviders(<Presentation {...source} />, { role: 'Training', lang: 'pt' })
    const trigger = screen.getByRole('button', { name: 'Ver slides' })
    await user.click(trigger)
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText('Slide 1 de 5')).toBeVisible()
    await user.keyboard('{ArrowRight}')
    expect(dialog.getByText('Slide 2 de 5')).toBeVisible()
    await user.keyboard('{End}')
    expect(dialog.getByText('Slide 5 de 5')).toBeVisible()
    await user.click(dialog.getByText('PDF'))
    expect(print).toHaveBeenCalledOnce()
    print.mockRestore()
    await user.click(dialog.getByText('Apresentar'))
    await user.keyboard('{Home}{Escape}')
    expect(dialog.getByText('Slide 1 de 5')).toBeVisible()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(trigger).toHaveFocus()
  })
})
