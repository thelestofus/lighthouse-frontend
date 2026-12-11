import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { cx } from '../../lib/cx'
import { useDismiss } from '../../hooks/useDismiss'
import { MOTION } from '../../hooks/motion'
import { usePresence } from '../../hooks/usePresence'
import styles from './Popover.module.css'

export type PopoverPlacement = 'bar' | 'belowEnd' | 'belowStart'

export interface PopoverTriggerProps {
  ref: RefObject<HTMLButtonElement | null>
  onClick: () => void
  'aria-expanded': boolean
  'aria-haspopup': 'true'
}

export interface PopoverProps {
  trigger: (props: PopoverTriggerProps) => ReactNode
  children: ReactNode | ((close: () => void) => ReactNode)
  placement?: PopoverPlacement
  width?: 220 | 320
  padding?: 8 | 12
  className?: string
}

export function Popover({ trigger, children, placement = 'belowEnd', width, padding = 8, className }: PopoverProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const dismissRefs = useMemo(() => [triggerRef, panelRef], [])

  const close = useCallback(() => {
    setOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }, [])

  useDismiss(dismissRefs, open, close)
  const { mounted, closing } = usePresence(open, MOTION.fast)

  return (
    <span className={placement === 'bar' ? styles.contents : styles.anchor}>
      {trigger({
        ref: triggerRef,
        onClick: () => setOpen((value) => !value),
        'aria-expanded': open,
        'aria-haspopup': 'true',
      })}
      {mounted ? (
        <div ref={panelRef} className={cx(styles.panel, closing && styles.closing, styles[placement], width && styles[`w${width}`], styles[`p${padding}`], className)}>
          {typeof children === 'function' ? children(close) : children}
        </div>
      ) : null}
    </span>
  )
}
