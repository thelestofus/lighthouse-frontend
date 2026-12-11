import styles from './Table.module.css'
import type { CellAlign } from './types'

const ALIGN_CLASS: Record<CellAlign, string> = {
  left: styles.alignLeft,
  right: styles.alignRight,
  center: styles.alignCenter,
}

export function alignClass(align: CellAlign): string {
  return ALIGN_CLASS[align]
}
