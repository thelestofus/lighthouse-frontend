import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { Link, useLocation } from 'react-router'
import { ASSISTANT } from '../../app/paths'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { dataSource } from '../../services/client'
import type { Role } from '../../services/session'
import { Icon } from '../Icon/Icon'
import { useVoice } from '../Voice/voiceContext'
import { useAssistantSession } from './assistantSession'
import type { AssistantSession } from './assistantSession'
import { Turn } from './AskTurn'
import type { Proposal } from './AskTurn'
import { Composer } from './Composer'
import styles from './AssistantDock.module.css'

type DockRole = Exclude<Role, 'Admin'>

const WIDTH_KEY = 'lighthouse.dock.width'
const OPEN_KEY = 'lighthouse.dock.open'
const MIN_WIDTH = 320
const MAX_WIDTH = 640
const DEFAULT_WIDTH = 400
const RAIL_WIDTH = 64
const STEP = 16
const OFFSET_PROPERTY = '--assistant-dock-width'

function clampWidth(value: number): number {
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(value)))
}

function storedWidth(): number {
  const value = Number(window.localStorage.getItem(WIDTH_KEY))
  return Number.isFinite(value) && value > 0 ? clampWidth(value) : DEFAULT_WIDTH
}

function useDockWidth() {
  const [width, setWidth] = useState(storedWidth)
  const drag = useRef<{ x: number; width: number } | null>(null)
  const save = (value: number) => {
    const next = clampWidth(value)
    setWidth(next)
    window.localStorage.setItem(WIDTH_KEY, String(next))
  }
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, width }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current) setWidth(clampWidth(drag.current.width + drag.current.x - event.clientX))
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    save(drag.current.width + drag.current.x - event.clientX)
    drag.current = null
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: width + STEP, ArrowRight: width - STEP, Home: MAX_WIDTH, End: MIN_WIDTH }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    save(next)
  }
  return { width, handlers: { onPointerDown, onPointerMove, onPointerUp, onKeyDown } }
}

function useFollowThread(count: number, last: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  const following = useRef(true)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const track = () => {
      following.current = node.scrollHeight - node.clientHeight - node.scrollTop < 80
    }
    node.addEventListener('scroll', track)
    return () => node.removeEventListener('scroll', track)
  }, [])
  useEffect(() => { following.current = true }, [count])
  useEffect(() => {
    const node = ref.current
    if (node && following.current) node.scrollTop = node.scrollHeight
  }, [count, last])
  return ref
}

function Thread({ session, proposal }: { session: AssistantSession; proposal?: Proposal }) {
  const { t } = useI18n()
  const last = session.turns.at(-1)
  const ref = useFollowThread(session.turns.length, last)
  return (
    <div ref={ref} className={styles.thread} data-voice-aside="">
      {session.turns.length === 0 ? (
        <p className={styles.empty}>{t('Ask about anything on the screen. With voice mode on, press the mic and talk.')}</p>
      ) : (
        session.turns.map((turn) => <Turn key={turn.id} turn={turn} conversationId={session.conversationId} proposal={proposal} onRetry={() => void session.retry(turn)} />)
      )}
    </div>
  )
}

function useDockOpen(turns: number, onAssistantPage: boolean) {
  const [open, setOpen] = useState(() => window.localStorage.getItem(OPEN_KEY) !== 'closed')
  const seen = useRef(turns)
  const change = (next: boolean) => {
    setOpen(next)
    window.localStorage.setItem(OPEN_KEY, next ? 'open' : 'closed')
  }
  useEffect(() => {
    if (turns > seen.current && !onAssistantPage) {
      setOpen(true)
      window.localStorage.setItem(OPEN_KEY, 'open')
    }
    seen.current = turns
  }, [turns, onAssistantPage])
  return { open, change }
}

function useOffset(width: number | null) {
  useEffect(() => {
    const root = document.documentElement
    if (width === null) {
      root.style.removeProperty(OFFSET_PROPERTY)
      return
    }
    root.style.setProperty(OFFSET_PROPERTY, `${width}px`)
    return () => {
      root.style.removeProperty(OFFSET_PROPERTY)
    }
  }, [width])
}

function DockPanel({ role, session, proposal }: { role: DockRole; session: AssistantSession; proposal?: Proposal }) {
  const { t } = useI18n()
  const { width, handlers } = useDockWidth()
  const { open, change } = useDockOpen(session.turns.length, false)
  const panelRef = useRef<HTMLElement>(null)
  const busy = session.turns.some((turn) => turn.status === 'asking')
  useOffset(open ? width : RAIL_WIDTH)

  useEffect(() => {
    panelRef.current?.style.setProperty('--dock-width', `${width}px`)
  }, [width, open])

  if (!open) {
    return (
      <aside aria-label={t('Rocky side chat')} className={styles.rail}>
        <button type="button" className={cx(styles.railButton, 'quiet')} aria-label={t('Open the side chat')} title={t('Open the side chat')} onClick={() => change(true)}>
          <Icon name="rocky" size={20} strokeWidth={1.6} />
        </button>
        <Link to={ASSISTANT[role]} className={cx(styles.railButton, 'quiet')} aria-label={t('Open in Ask Rocky')} title={t('Open in Ask Rocky')}>
          <Icon name="expand" size={18} strokeWidth={1.6} />
        </Link>
      </aside>
    )
  }

  return (
    <aside ref={panelRef} aria-label={t('Rocky side chat')} className={styles.dock}>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={t('Resize the side chat')}
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MAX_WIDTH}
        aria-valuenow={width}
        tabIndex={0}
        className={styles.handle}
        {...handlers}
      >
        <span aria-hidden="true" className={styles.grip} />
      </div>
      <header className={styles.header}>
        <Icon name="rocky" size={18} strokeWidth={1.6} className={styles.mark} />
        <span className={styles.title}>Rocky</span>
        <button type="button" className={cx(styles.iconButton, 'quiet')} aria-label={t('New conversation')} title={t('New conversation')} onClick={session.startNew}>
          <Icon name="edit" size={18} strokeWidth={1.5} />
        </button>
        <Link to={ASSISTANT[role]} className={cx(styles.iconButton, 'quiet')} aria-label={t('Open in Ask Rocky')} title={t('Open in Ask Rocky')}>
          <Icon name="expand" size={18} strokeWidth={1.6} />
        </Link>
        <button type="button" className={cx(styles.iconButton, 'quiet')} aria-label={t('Collapse the side chat')} title={t('Collapse the side chat')} onClick={() => change(false)}>
          <Icon name="chevronRightLarge" size={18} strokeWidth={1.6} />
        </button>
      </header>
      <Thread session={session} proposal={proposal} />
      <div className={styles.composer}>
        <Composer placeholder={t('Ask Rocky')} disabled={session.opening} cancelFailed={session.cancelFailed} onCancel={busy ? session.cancel : undefined} onSubmit={(text) => void session.ask(text)} />
      </div>
    </aside>
  )
}

export function AssistantDock({ role, proposal }: { role: Role; proposal?: Proposal }) {
  const session = useAssistantSession()
  const voice = useVoice()
  const { pathname } = useLocation()
  if (role === 'Admin' || !session || dataSource() !== 'api') return null
  if (pathname.startsWith(ASSISTANT[role])) return null
  if (!voice?.enabled && session.turns.length === 0) return null
  return <DockPanel role={role} session={session} proposal={proposal} />
}
