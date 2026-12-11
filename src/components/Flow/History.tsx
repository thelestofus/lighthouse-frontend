import type { ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import { STATES } from '../StateBadge/StateBadge'
import type { StateKey } from '../StateBadge/StateBadge'
import styles from './Flow.module.css'

export interface HistoryItem {
  when: string
  who: string
  what: string
  state: StateKey
  sent?: boolean
  note?: ReactNode
}

export function History({ items }: { items: readonly HistoryItem[] }) {
  return (
    <ol className={styles.history}>
      {items.map((item, index) => {
        const [stateTone, stateIcon] = STATES[item.state]
        const [tone, icon] = item.sent ? (['muted', 'arrowUpCircle'] as const) : [stateTone, stateIcon]
        return (
          <li key={index} className={styles.event}>
            {index < items.length - 1 && <span aria-hidden="true" className={styles.rail} />}
            <span className={styles.marker}>
              <Icon name={icon} size={20} strokeWidth={1.6} tone={tone} />
            </span>
            <div>
              <div className={styles.stepName}>{item.what}</div>
              <div className={styles.who}>{item.when ? `${item.who} · ${item.when}` : item.who}</div>
              {item.note && <div className={styles.note}>{item.note}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
