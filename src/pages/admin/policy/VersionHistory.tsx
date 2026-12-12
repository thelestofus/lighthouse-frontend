import { useId } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { useI18n } from '../../../i18n/useI18n'
import styles from '../Admin.module.css'

export interface PublishedVersion {
  revision: number
  publishedBy: string
  publishedAt: string
}

export function VersionHistory({ revisions, onLoad }: { revisions: readonly PublishedVersion[]; onLoad: (index: number) => void }) {
  const { t, fmt } = useI18n()
  const id = useId()
  return (
    <aside aria-labelledby={id} className={styles.history}>
      <h3 id={id} className={styles.historyTitle}><Icon name="clock" />{t('Version history')}</h3>
      <ol className={styles.revisions}>
        {revisions.map((revision, index) => (
          <li key={revision.revision} className={styles.revision}>
            <div>
              <div className={styles.strong}>{t('Version {0}', revision.revision)}{index === 0 && <span className={styles.muted}> · {t('in use')}</span>}</div>
              <div className={styles.muted}>{revision.publishedBy} · {fmt.date(revision.publishedAt)} {fmt.time(revision.publishedAt)}</div>
            </div>
            {index > 0 && <Button kind="out" size="sm" aria-label={t('Load version {0}', revision.revision)} onClick={() => onLoad(index)}>{t('Load')}</Button>}
          </li>
        ))}
      </ol>
      <p className={styles.note}>{t('Loading copies the version into the editor. Nothing changes until you publish.')}</p>
    </aside>
  )
}

export function DirtyBar({ summary, next, busy, onDiscard, onPublish }: { summary: string; next: number; busy: boolean; onDiscard: () => void; onPublish: () => void }) {
  const { t } = useI18n()
  return (
    <div role="region" aria-label={t('Unpublished changes')} className={styles.dirty}>
      <span className={styles.dirtyIcon}><Icon name="modified" /></span>
      <span className={styles.dirtyText}>
        <span className={styles.strong}>{t('Unpublished changes')}</span>
        <span className={styles.dirtySummary}>{summary}</span>
      </span>
      <Button kind="out" size="sm" onClick={onDiscard} disabled={busy}>{t('Discard')}</Button>
      <Button size="sm" onClick={onPublish} busy={busy}>{t('Publish version {0}', next)}</Button>
    </div>
  )
}
