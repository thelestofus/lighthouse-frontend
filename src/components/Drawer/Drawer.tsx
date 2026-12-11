import { useId, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../../lib/cx'
import { MOTION } from '../../hooks/motion'
import { useDismiss } from '../../hooks/useDismiss'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { usePresence } from '../../hooks/usePresence'
import { useI18n } from '../../i18n/useI18n'
import { CloseButton } from '../Modal/CloseButton'
import { useScrollLock } from '../Modal/useScrollLock'
import styles from './Drawer.module.css'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}

export function Drawer({ open, onClose, title, children }: DrawerProps) {
  const { t } = useI18n()
  const { mounted, closing } = usePresence(open, MOTION.slow)
  const panelRef = useRef<HTMLElement>(null)
  const dismissRefs = useMemo(() => [panelRef], [])
  const titleId = useId()

  useFocusTrap(panelRef, open)
  useDismiss(dismissRefs, open, onClose)
  useScrollLock(mounted)

  if (!mounted) return null

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx(styles.backdrop, closing && styles.backdropClosing)}>
      <aside ref={panelRef} aria-label={t('Details')} tabIndex={-1} className={cx(styles.panel, closing && styles.panelClosing)}>
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>{title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        {children}
      </aside>
    </div>,
    document.body,
  )
}
