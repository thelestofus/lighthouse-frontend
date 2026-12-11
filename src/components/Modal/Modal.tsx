import { useId, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../../lib/cx'
import { MOTION } from '../../hooks/motion'
import { useDismiss } from '../../hooks/useDismiss'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { usePresence } from '../../hooks/usePresence'
import { CloseButton } from './CloseButton'
import { useScrollLock } from './useScrollLock'
import styles from './Modal.module.css'

export type ModalWidth = 520 | 560 | 580 | 600 | 620 | 640 | 680 | 720

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  width?: ModalWidth
  footer?: ReactNode
  children: ReactNode
}

export function Modal({ open, onClose, title, width = 560, footer, children }: ModalProps) {
  const { mounted, closing } = usePresence(open, MOTION.modalOut)
  const dialogRef = useRef<HTMLDivElement>(null)
  const dismissRefs = useMemo(() => [dialogRef], [])
  const titleId = useId()

  useFocusTrap(dialogRef, open)
  useDismiss(dismissRefs, open, onClose)
  useScrollLock(mounted)

  if (!mounted) return null

  return createPortal(
    <div className={cx(styles.backdrop, closing && styles.backdropClosing)}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(styles.dialog, styles[`w${width}`], closing && styles.dialogClosing)}
      >
        <div className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className={styles.body}>{children}</div>
        {footer ? <div className={styles.footer}>{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
