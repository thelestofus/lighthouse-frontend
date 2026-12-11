import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import { FLOW_STATES } from './flowStates'
import type { FlowItem } from './flowStates'
import styles from './Flow.module.css'

export function Stepper({ items }: { items: readonly FlowItem[] }) {
  return (
    <div className={styles.stepper}>
      {items.map((item) => {
        const { tone, icon } = FLOW_STATES[item.state]
        return (
          <div key={item.name} className={cx(styles.stepperItem, item.state === 'now' && styles.stepperNow)}>
            <Icon name={icon} size={20} strokeWidth={item.state === 'locked' ? 1.5 : 1.6} tone={tone} />
            <div>
              <div className={styles.stepName}>{item.name}</div>
              <div className={styles.who}>{item.who}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
