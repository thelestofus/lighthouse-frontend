import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { cx } from '../../lib/cx'
import { MOTION } from '../../hooks/motion'
import { usePresence } from '../../hooks/usePresence'
import { useI18n } from '../../i18n/useI18n'
import { Icon } from '../Icon/Icon'
import styles from './Toast.module.css'

export interface ToastProps {
  open: boolean
  children: ReactNode
  onClose?: () => void
  dismissible?: boolean
  autoHideMs?: number
}

export function Toast({ open, children, onClose, dismissible = false, autoHideMs }: ToastProps) {
  const { t } = useI18n()
  const { mounted, closing } = usePresence(open, MOTION.fast)
  const shown = useRef(children)
  if (open) shown.current = children
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const canAutoHide = onClose !== undefined && autoHideMs !== undefined

  useEffect(() => {
    if (!open || !canAutoHide || autoHideMs === undefined) return
    const id = window.setTimeout(() => closeRef.current?.(), autoHideMs)
    return () => window.clearTimeout(id)
  }, [open, canAutoHide, autoHideMs])

  if (!mounted) return null

  return (
    <div role="status" className={cx(styles.toast, dismissible && styles.dismissible, closing && styles.toastClosing)}>
      <Icon name="check" size={18} strokeWidth={1.7} />
      <span className={styles.text}>{open ? children : shown.current}</span>
      {dismissible ? (
        <button type="button" className={styles.dismiss} onClick={onClose} aria-label={t('Dismiss')}>
          <Icon name="clear" size={14} strokeWidth={1.6} />
        </button>
      ) : null}
    </div>
  )
}
