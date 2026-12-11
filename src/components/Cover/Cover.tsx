import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import styles from './Cover.module.css'

export type CoverRatio = '16 / 9' | '5 / 2'
export type CoverRadius = 0 | 8 | 10 | 12

export interface CoverProps {
  provider: string
  ratio?: CoverRatio
  radius?: CoverRadius
}

function providerClass(provider: string): string {
  if (provider === 'IFCAM') return styles.ifcam
  if (provider === 'LinkedIn' || provider === 'LinkedIn Learning') return styles.linkedin
  if (provider === 'Pluralsight') return styles.pluralsight
  return styles.fallback
}

export function Cover({ provider, ratio = '16 / 9', radius = 10 }: CoverProps) {
  const shape = cx(ratio === '16 / 9' ? styles.wide : styles.banner, styles[`radius${radius}`])
  return (
    <div aria-hidden="true" className={cx(styles.cover, shape, providerClass(provider))}>
      <Icon name="book" size={36} strokeWidth={1.3} />
    </div>
  )
}
