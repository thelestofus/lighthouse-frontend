import { useId, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { Resource } from '../../hooks/useResource'
import { useDismiss } from '../../hooks/useDismiss'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useI18n } from '../../i18n/useI18n'
import { groupConversations, groupOf } from '../../lib/conversationGroups'
import type { ConversationGroupKey } from '../../lib/conversationGroups'
import { cx } from '../../lib/cx'
import type { ConversationSummary } from '../../services/types/assistant-conversations'
import { AsyncContent } from '../Async/AsyncContent'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import styles from './ConversationHistory.module.css'

export interface ConversationHistoryProps {
  conversations: Resource<ConversationSummary[]>
  activeId: string | null
  openFailed: boolean
  overlay: boolean
  onOpen: (id: string) => void
  onNew: () => void
  onHide: () => void
}

const GROUP_LABELS: Record<ConversationGroupKey, string> = {
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Previous 7 days',
  older: 'Older',
}

function ConversationEntry({ item, active, now, onOpen }: { item: ConversationSummary; active: boolean; now: Date; onOpen: (id: string) => void }) {
  const { fmt } = useI18n()
  const recent = groupOf(item.updatedAt, now)
  const when = recent === 'today' || recent === 'yesterday' ? fmt.time(item.updatedAt) : fmt.date(item.updatedAt)
  return (
    <li>
      <button type="button" className={styles.item} aria-current={active || undefined} title={item.title} onClick={() => onOpen(item.id)}>
        <span className={styles.itemTitle}>{item.title}</span>
        <span className={styles.itemWhen}>{when}</span>
      </button>
    </li>
  )
}

function ConversationGroups({ items, query, activeId, onOpen }: { items: readonly ConversationSummary[]; query: string; activeId: string | null; onOpen: (id: string) => void }) {
  const { t } = useI18n()
  const baseId = useId()
  const now = useMemo(() => new Date(), [])
  const groups = groupConversations(items, query, now)
  if (groups.length === 0) return <p className={styles.note}>{t('No conversation matches “{0}”.', query.trim())}</p>
  return (
    <nav aria-label={t('Previous conversations')} className={styles.groups}>
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`${baseId}-${group.key}`}>
          <h3 id={`${baseId}-${group.key}`} className={styles.groupTitle}>
            {t(GROUP_LABELS[group.key])}
          </h3>
          <ul className={styles.list}>
            {group.items.map((item) => (
              <ConversationEntry key={item.id} item={item} active={item.id === activeId} now={now} onOpen={onOpen} />
            ))}
          </ul>
        </section>
      ))}
    </nav>
  )
}

function Overlay({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const panelRef = useRef<HTMLDivElement>(null)
  const refs = useMemo(() => [panelRef], [])
  useFocusTrap(panelRef, true)
  useDismiss(refs, true, onClose)
  return (
    <div className={styles.backdrop}>
      <div ref={panelRef} className={styles.overlayPanel}>
        {children}
      </div>
    </div>
  )
}

export function ConversationHistory({ conversations, activeId, openFailed, overlay, onOpen, onNew, onHide }: ConversationHistoryProps) {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const titleId = useId()
  const searchId = useId()
  const panel = (
    <aside aria-labelledby={titleId} className={cx(styles.panel, overlay && styles.panelOverlay)}>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {t('Conversations')}
        </h2>
        <button type="button" className={cx(styles.iconButton, 'quiet')} aria-label={t('Hide conversations')} title={t('Hide conversations')} aria-expanded="true" onClick={onHide}>
          <Icon name={overlay ? 'close' : 'panel'} size={18} strokeWidth={1.5} />
        </button>
      </div>
      <Button kind="out" full onClick={onNew}>
        <Icon name="plus" size={16} strokeWidth={1.8} />
        {t('New conversation')}
      </Button>
      <div className={styles.search}>
        <Icon name="search" size={16} strokeWidth={1.6} />
        <label htmlFor={searchId} className={styles.srOnly}>
          {t('Search conversations')}
        </label>
        <input id={searchId} type="search" value={query} placeholder={t('Search conversations')} onChange={(event) => setQuery(event.target.value)} className={styles.searchInput} />
      </div>
      {openFailed && (
        <p role="alert" className={styles.problem}>
          {t('The conversation could not load. Try again.')}
        </p>
      )}
      <AsyncContent
        resource={conversations}
        skeleton={<p className={styles.note}>{t('Loading')}</p>}
        error={(retry) => (
          <div className={styles.note}>
            <p role="alert">{t('The conversations could not load.')}</p>
            <Button kind="out" size="sm" onClick={retry}>
              {t('Try again')}
            </Button>
          </div>
        )}
        isEmpty={(items) => items.length === 0}
        empty={<p className={styles.note}>{t('No conversations yet.')}</p>}
      >
        {(items) => <ConversationGroups items={items} query={query} activeId={activeId} onOpen={onOpen} />}
      </AsyncContent>
    </aside>
  )
  return overlay ? <Overlay onClose={onHide}>{panel}</Overlay> : panel
}
