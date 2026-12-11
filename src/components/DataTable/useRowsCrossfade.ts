import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'
import styles from './DataTable.module.css'

interface Snapshot {
  viewKey: string
  height: number
  table: Node | null
}

function rowsDuration(element: HTMLElement): number {
  return parseFloat(getComputedStyle(element).getPropertyValue('--dur-rows')) || 0
}

function showGhost(scroll: HTMLElement, table: Node, duration: number) {
  const ghost = document.createElement('div')
  ghost.setAttribute('aria-hidden', 'true')
  ghost.inert = true
  ghost.className = styles.ghost
  ghost.appendChild(table)
  scroll.appendChild(ghost)
  const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-out' })
  fade.onfinish = () => ghost.remove()
  fade.oncancel = () => ghost.remove()
}

function resize(scroll: HTMLElement, from: number, to: number, duration: number) {
  if (from === to) return
  scroll.classList.add(styles.resizing)
  const grow = scroll.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration, easing: 'ease-out' })
  const done = () => {
    const others = scroll.getAnimations().filter((animation) => animation !== grow && animation.playState === 'running')
    if (others.length === 0) scroll.classList.remove(styles.resizing)
  }
  grow.onfinish = done
  grow.oncancel = done
}

export function useRowsCrossfade(viewKey: string): RefObject<HTMLDivElement | null> {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const snapshot = useRef<Snapshot | null>(null)

  useLayoutEffect(() => {
    const scroll = scrollRef.current
    if (!scroll) return
    const previous = snapshot.current
    const height = scroll.offsetHeight
    const duration = rowsDuration(scroll)
    const canAnimate = typeof scroll.animate === 'function' && duration > 0
    if (previous && previous.viewKey !== viewKey && canAnimate) {
      if (previous.table) showGhost(scroll, previous.table, duration)
      resize(scroll, previous.height, height, duration)
    }
    const table = scroll.querySelector('table')
    snapshot.current = { viewKey, height, table: table ? table.cloneNode(true) : null }
  })

  return scrollRef
}
