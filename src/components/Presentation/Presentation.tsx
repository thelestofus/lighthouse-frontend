import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { saveBlob } from '../../lib/fileDownload'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import { CloseButton } from '../Modal/CloseButton'
import { useScrollLock } from '../Modal/useScrollLock'
import { buildDeck } from './deck'
import type { Deck, Exhibit, Slide, Source, Theme } from './deck'
import styles from './Presentation.module.css'

function Data({ exhibit }: { exhibit: Exhibit }) {
  const { rows, headings, plot, kpi } = exhibit
  if (kpi) return (
    <dl className={styles.metrics}>
      {rows.map(([label, value], i) => <div key={i}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  )
  if (plot) return (
    <div className={styles.bars}>
      {rows.map(([label, value], i) => (
        <div key={i}>
          <span>{label}</span>
          <progress aria-hidden="true" value={plot.values[i]} max={plot.maximum} />
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  )
  const dense = rows.some((row) => row.some((value) => value.length > 35))
  return (
    <table className={cx(styles.table, dense && styles.dense)}>
      <thead><tr>{headings.map((label, i) => <th key={i}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody>
    </table>
  )
}

function Page({ slide, deck, number }: { slide?: Slide; deck: Deck; number: number }) {
  const brand = <strong className={styles.brand}><Icon name="logo" />Lighthouse</strong>
  if (!slide) return (
    <section className={cx(styles.page, styles.cover)}>
      {brand}
      <h2 className={deck.title.length > 85 ? styles.long : undefined}>{deck.title}</h2>
      <em>{deck.date}</em>
    </section>
  )
  return (
    <section className={styles.page}>
      <h2 className={slide.title.length > 55 ? styles.long : undefined}>{slide.title}</h2>
      {slide.exhibit ? (
        <>
          {slide.lines.length > 0 && <p className={styles.lead}>{slide.lines.join(' ')}</p>}
          <div className={styles.visual}><Data exhibit={slide.exhibit} /></div>
        </>
      ) : (
        <ol className={styles.narrative}>{slide.lines.map((line, i) => <li key={i}>{line}</li>)}</ol>
      )}
      {slide.note && <p className={styles.note}>{slide.note}</p>}
      <footer>{brand}<span>{deck.date}</span><span>{number}</span></footer>
    </section>
  )
}

function Viewer({ source, close }: { source: Source; close: () => void }) {
  const labels = useI18n()
  const { t } = labels
  const deck = useMemo(() => buildDeck(source, labels), [source, labels])
  const [index, setIndex] = useState(0)
  const [theme, setTheme] = useState<Theme>('executive')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [presenting, setPresenting] = useState(false)
  const dialog = useRef<HTMLDivElement>(null)
  useFocusTrap(dialog, true)
  useScrollLock(true)
  useEffect(() => {
    const element = dialog.current
    element?.focus()
    const changed = () => setPresenting(document.fullscreenElement === element)
    document.addEventListener('fullscreenchange', changed)
    return () => document.removeEventListener('fullscreenchange', changed)
  }, [])
  const end = deck.slides.length
  const page = Math.min(end, index)
  const go = (to: number) => setIndex(Math.max(0, Math.min(end, to)))
  const keys = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      if (presenting) exit()
      else close()
      return
    }
    if (event.target instanceof HTMLSelectElement && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const moves: Record<string, number> = { ArrowRight: page + 1, ArrowLeft: page - 1, PageDown: page + 1, PageUp: page - 1, Home: 0, End: end }
    if (moves[event.key] !== undefined) {
      event.preventDefault()
      go(moves[event.key])
    }
  }
  useEffect(() => {
    document.addEventListener('keydown', keys, true)
    return () => document.removeEventListener('keydown', keys, true)
  })
  function exit() {
    setPresenting(false)
    if (document.fullscreenElement === dialog.current && document.exitFullscreen) void document.exitFullscreen()
  }
  function present() {
    setPresenting(true)
    dialog.current?.focus()
    void dialog.current?.requestFullscreen?.().catch(() => undefined)
  }
  async function download() {
    dialog.current?.focus()
    setBusy(true)
    setFailed(false)
    try {
      const { powerpoint } = await import('./powerpoint')
      const file = await powerpoint(deck, theme)
      const name = deck.title.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 65).replace(/^-|-$/g, '')
      saveBlob(file, 'Lighthouse-' + (name || 'Rocky') + '.pptx')
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  return createPortal(
    <div className={cx(styles.viewer, theme !== 'executive' && styles[theme], presenting && styles.presenting)} role="dialog" aria-modal="true" aria-label={t('Presentation')} tabIndex={-1} ref={dialog}>
      {!presenting && (
        <div className={styles.toolbar}>
          <select aria-label={t('Slide theme')} value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
            <option value="executive">{t('Executive')}</option>
            <option value="review">{t('Team review')}</option>
            <option value="risk">{t('Risk review')}</option>
          </select>
          <Button size="sm" kind="out" onClick={() => window.print()}><Icon name="doc" />PDF</Button>
          <Button size="sm" kind="out" busy={busy} onClick={() => void download()}><Icon name="download" />PowerPoint</Button>
          <Button size="sm" onClick={present}><Icon name="expand" />{t('Present')}</Button>
          <CloseButton onClick={close} />
        </div>
      )}
      {failed && <div role="alert" className={styles.error}>{t('Could not export PowerPoint. Try again.')}</div>}
      <div className={styles.stage}>
        {[undefined, ...deck.slides].map((slide, i) => (
          <div key={i} className={cx(styles.frame, page !== i && styles.hidden)} aria-hidden={i !== page}>
            <Page slide={slide} number={i + 1} deck={deck} />
          </div>
        ))}
      </div>
      <div className={styles.controls}>
        <Button size="sm" kind="out" aria-label={t('Previous slide')} disabled={!page} onClick={() => go(page - 1)}><Icon name="chevronLeft" /></Button>
        <span aria-live="polite">{t('Slide {0} of {1}', page + 1, end + 1)}</span>
        <Button size="sm" kind="out" aria-label={t('Next slide')} disabled={page === end} onClick={() => go(page + 1)}><Icon name="chevronRight" /></Button>
        {presenting && <Button size="sm" kind="out" onClick={exit}>{t('End presentation')}</Button>}
      </div>
    </div>, document.body,
  )
}

export function Presentation(source: Source) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  if ('report' in source && source.report.charts.length === 0) return null
  return (
    <>
      <Button className={styles.trigger} size="sm" kind="out" onClick={() => setOpen(true)}><Icon name="board" />{t('View slides')}</Button>
      {open && <Viewer source={source} close={() => setOpen(false)} />}
    </>
  )
}
