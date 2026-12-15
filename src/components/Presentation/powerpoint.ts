import PptxGenJS from 'pptxgenjs'
import type { Deck, Exhibit, Theme } from './deck'

const INK = '1B3A4B'
const WHITE = 'FFFFFF'
const MUTED = '506874'
const FONT = 'Arial'
const WIDTH = 11.93
const THEMES: Record<Theme, { cover: string; accent: string }> = {
  executive: { cover: INK, accent: '007C89' },
  review: { cover: '00626D', accent: '00626D' },
  risk: { cover: '67243C', accent: 'A31D38' },
}

function text(slide: PptxGenJS.Slide, value: string, y: number, h: number, fontSize: number, options: PptxGenJS.TextPropsOptions = {}) {
  slide.addText(value, { x: 0.7, y, w: WIDTH, h, fontFace: FONT, fontSize, color: INK, margin: 0, valign: 'middle', fit: 'shrink', paraSpaceAfter: 0, ...options })
}

function visual(slide: PptxGenJS.Slide, item: Exhibit, y: number, accent: string) {
  const box = { x: 0.7, w: WIDTH, y, h: 6.25 - y }
  const { rows, headings, plot } = item
  if (item.kpi) {
    const width = WIDTH / rows.length
    rows.forEach(([label, value], i) => {
      const area = { x: box.x + i * width, w: width - 0.12 }
      text(slide, value, y + box.h * 0.25, 1, 44, { ...area, color: accent, bold: true })
      text(slide, label, y + box.h * 0.25 + 1, 0.8, 19, { ...area, valign: 'top' })
    })
  } else if (plot) {
    slide.addChart('bar', [{ name: headings[1], labels: rows.map(([name]) => name).reverse(), values: [...plot.values].reverse() }], {
      ...box, barDir: 'bar', barGrouping: 'clustered', chartColors: [accent], showLegend: false,
      showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: plot.format, dataLabelColor: INK,
      dataLabelFontBold: true, dataLabelFontSize: 13, dataLabelFontFace: FONT,
      catAxisLabelFontFace: FONT, catAxisLabelColor: INK, catAxisLabelFontSize: 13, catAxisLineShow: false,
      valAxisMinVal: 0, valAxisMaxVal: plot.maximum * 1.24, valAxisHidden: true, valGridLine: { style: 'none' },
    })
  } else {
    const data = [headings, ...rows].map((row, i) => row.map((value, j): PptxGenJS.TableCell => ({
      text: value, options: { bold: !i, color: i ? INK : WHITE, fill: { color: i ? (i % 2 ? 'EEF4F6' : WHITE) : accent }, align: j ? 'right' : 'left' },
    })))
    slide.addTable(data, {
      ...box, autoPage: false, border: { type: 'none' }, fontFace: FONT, fontSize: rows.some((row) => row.some((v) => v.length > 35)) ? 12 : 15,
      margin: 0.06, valign: 'middle', rowH: Math.min(0.73, box.h / data.length),
    })
  }
}

export async function powerpoint(deck: Deck, theme: Theme): Promise<Blob> {
  const file = new PptxGenJS()
  file.layout = 'LAYOUT_WIDE'
  file.author = 'Lighthouse'
  file.title = deck.title
  file.theme = { headFontFace: FONT, bodyFontFace: FONT }
  const { cover, accent } = THEMES[theme]
  const first = file.addSlide()
  first.background = { color: cover }
  text(first, 'Lighthouse', 0.63, 0.45, 20, { bold: true, color: WHITE })
  text(first, deck.title, 1.67, 3.8, 50, { bold: true, color: WHITE, objectName: 'Title' })
  text(first, deck.date, 6.18, 0.55, 17, { color: WHITE, italic: true })
  first.addNotes([deck.date, ...deck.sources].join('\n'))
  file.defineSlideMaster({
    title: 'LIGHTHOUSE', background: { color: WHITE },
    objects: [{ text: { text: 'Lighthouse', options: { x: 0.7, y: 6.87, w: 1.55, h: 0.3, margin: 0, fontFace: FONT, fontSize: 13, color: accent, bold: true } } }],
    slideNumber: { x: 12, y: 6.87, w: 0.6, h: 0.3, margin: 0, align: 'right', fontFace: FONT, fontSize: 11, color: MUTED },
  })
  for (const page of deck.slides) {
    const slide = file.addSlide({ masterName: 'LIGHTHOUSE' })
    text(slide, page.title, 0.32, 1.04, page.title.length > 55 ? 24 : 32, { bold: true, objectName: 'Title' })
    if (page.exhibit) {
      if (page.lines.length) text(slide, page.lines.join(' '), 1.43, 0.9, 17)
      visual(slide, page.exhibit, page.lines.length ? 2.45 : 1.58, accent)
    } else {
      const step = 4.65 / page.lines.length
      page.lines.forEach((line, i) => {
        text(slide, String(i + 1).padStart(2, '0'), 1.59 + i * step, step, 17, { w: 0.55, color: accent, bold: true })
        text(slide, line, 1.59 + i * step, step, page.lines.length === 1 ? 30 : 21, { x: 1.45, w: WIDTH - 0.75 })
      })
    }
    if (page.note) text(slide, page.note, 6.32, 0.43, 11, { color: MUTED, italic: true })
    text(slide, deck.date, 6.87, 0.3, 11, { x: 2.3, w: 8.9, color: MUTED })
    slide.addNotes([...new Set([deck.title, page.note, deck.date, ...deck.sources].filter(Boolean))].join('\n'))
  }
  const blob = await file.write({ outputType: 'blob', compression: true })
  if (!(blob instanceof Blob)) throw new Error('Invalid presentation output')
  return blob
}
