import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { Icon } from '../Icon/Icon'
import { FLOW_STATES } from './flowStates'
import type { FlowItem } from './flowStates'
import styles from './Flow.module.css'

export function Steps({ items }: { items: readonly FlowItem[] }) {
  const { t } = useI18n()
  return (
    <ol className={styles.steps}>
      {items.map((item, index) => {
        const { tone, icon, label } = FLOW_STATES[item.state]
        const last = index === items.length - 1
        return (
          <li key={item.name} className={styles.step}>
            <div className={styles.stepTop}>
              <span className={cx(styles.badge, styles[tone])}>
                <Icon name={icon} size={18} strokeWidth={1.7} />
              </span>
              {!last && <span aria-hidden="true" className={cx(styles.connector, item.state === 'done' && styles.connectorDone)} />}
            </div>
            <div>
              <div className={styles.stepName}>
                {`${item.name} `}<span className={cx(styles.stepState, styles[tone])}>{t(label)}</span>
              </div>
              <div className={styles.who}>{item.who}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
