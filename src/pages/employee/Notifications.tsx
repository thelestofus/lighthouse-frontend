import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Modal } from '../../components/Modal/Modal'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton, TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { Toast } from '../../components/Toast/Toast'
import { useNotifications } from '../../hooks/useNotifications'
import { useI18n } from '../../i18n/useI18n'
import { countUnread, markNotificationRead } from '../../services/notifications'
import type { NotificationsView } from '../../services/types/employee-learning'
import { NotificationRow } from './notifications/NotificationRow'
import { SegmentedFilter } from './notifications/SegmentedFilter'
import styles from './notifications/Notifications.module.css'

function NotificationsSkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

function useUnreadSummary(unread: number) {
  const { t } = useI18n()
  if (unread === 0) return t('All read.')
  if (unread === 1) return t('1 unread.')
  return `${t('{0} unread', unread)}.`
}

function NotificationsContent({ view }: { view: NotificationsView }) {
  const { t } = useI18n()
  const [filter, setFilter] = useState(view.initial.filter)
  const [read, setRead] = useState<string[]>(view.initial.read)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(view.initial.toast)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const unread = countUnread(view.items, read)
  const summary = useUnreadSummary(unread)
  const shown = view.items.filter((item) => filter === 'all' || (item.unread && !read.includes(item.id)))

  const markIds = async (ids: string[]): Promise<string[]> => {
    setBusy(true)
    setFailed(false)
    const results = await Promise.allSettled(ids.map(markNotificationRead))
    const done = ids.filter((_, index) => results[index]?.status === 'fulfilled')
    setRead((current) => [...current, ...done])
    setFailed(done.length < ids.length)
    setBusy(false)
    return done
  }
  const markOne = async (id: string) => {
    if ((await markIds([id])).length > 0) setToast(t('Marked as read.'))
  }
  const markAll = async () => {
    setConfirmOpen(false)
    const done = await markIds(view.items.filter((item) => item.unread && !read.includes(item.id)).map((item) => item.id))
    if (done.length > 0) setToast(done.length === 1 ? t('1 notification marked as read.') : t('{0} notifications marked as read.', done.length))
  }

  return (
    <>
      <PageHeader
        title={t('Notifications')}
        subtitle={`${summary} ${t('Shown in the app only. No email is sent.')}`}
        actions={
          unread > 0 ? (
            <Button kind="out" busy={busy} onClick={() => setConfirmOpen(true)}>
              {t('Mark all as read')}
            </Button>
          ) : (
            <button type="button" disabled className={styles.disabledAll}>
              {t('Mark all as read')}
            </button>
          )
        }
      />
      <div className={styles.stack}>
        {failed && (
          <p role="alert" className={styles.failure}>
            {t('Some notifications could not be marked as read. Try again.')}
          </p>
        )}
        <SegmentedFilter active={filter} allLabel={t('All ({0})', view.items.length)} unreadLabel={t('Unread ({0})', unread)} onSelect={setFilter} />
        {shown.length > 0 ? (
          <ul className={styles.list}>
            {shown.map((item) => (
              <NotificationRow key={item.id} item={item} unread={item.unread && !read.includes(item.id)} busy={busy} onMarkRead={() => void markOne(item.id)} />
            ))}
          </ul>
        ) : (
          <EmptyState
            title={t('No unread notifications')}
            text={t('Everything is read. Show all to see earlier notifications.')}
            action={
              <Button kind="out" onClick={() => setFilter('all')}>
                {t('Show all')}
              </Button>
            }
          />
        )}
      </div>
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={unread === 1 ? t('Mark 1 notification as read?') : t('Mark {0} notifications as read?', unread)}
        footer={
          <>
            <Button kind="out" onClick={() => setConfirmOpen(false)}>
              {t('Cancel')}
            </Button>
            <Button aria-label={t('Mark all as read now')} busy={busy} onClick={() => void markAll()}>
              {t('Mark all as read')}
            </Button>
          </>
        }
      >
        <p className={styles.modalText}>{t('They stay in the list, without the unread mark. Nothing else changes.')}</p>
      </Modal>
      <Toast open={toast !== null} dismissible onClose={() => setToast(null)} autoHideMs={6000}>
        {toast}
      </Toast>
    </>
  )
}

export default function Notifications() {
  const { t } = useI18n()
  const resource = useNotifications()
  return (
    <Page title={t('Lighthouse · Notifications')} width="wide">
      <AsyncContent resource={resource} skeleton={<NotificationsSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(view) => <NotificationsContent view={view} />}
      </AsyncContent>
    </Page>
  )
}
