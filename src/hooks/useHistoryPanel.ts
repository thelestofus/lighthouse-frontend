import { useCallback, useEffect, useState } from 'react'

export const HISTORY_PANEL_KEY = 'lighthouse.assistant.history'
export const NARROW_QUERY = '(max-width: 64em)'

function storedShown(): boolean {
  return window.localStorage.getItem(HISTORY_PANEL_KEY) !== 'hidden'
}

function narrowNow(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(NARROW_QUERY).matches
}

export interface HistoryPanel {
  open: boolean
  overlay: boolean
  show: () => void
  hide: () => void
}

export function useHistoryPanel(): HistoryPanel {
  const [shown, setShown] = useState(storedShown)
  const [narrow, setNarrow] = useState(narrowNow)
  const [overlayOpen, setOverlayOpen] = useState(false)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(NARROW_QUERY)
    const update = () => {
      setNarrow(query.matches)
      setOverlayOpen(false)
    }
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  const show = useCallback(() => {
    if (narrow) {
      setOverlayOpen(true)
      return
    }
    window.localStorage.setItem(HISTORY_PANEL_KEY, 'shown')
    setShown(true)
  }, [narrow])

  const hide = useCallback(() => {
    if (narrow) {
      setOverlayOpen(false)
      return
    }
    window.localStorage.setItem(HISTORY_PANEL_KEY, 'hidden')
    setShown(false)
  }, [narrow])

  return { open: narrow ? overlayOpen : shown, overlay: narrow, show, hide }
}
