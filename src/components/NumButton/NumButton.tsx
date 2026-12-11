import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../../lib/cx'
import styles from './NumButton.module.css'

export interface NumButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  children: ReactNode
}

export function NumButton({ children, className, type = 'button', ...rest }: NumButtonProps) {
  return (
    <button {...rest} type={type} className={cx('num', styles.num, className)}>
      {children}
    </button>
  )
}
