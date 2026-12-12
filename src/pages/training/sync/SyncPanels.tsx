import { Drawer } from '../../../components/Drawer/Drawer'
import { Facts, Stack } from '../../../components/Layout/Blocks'
import { Modal } from '../../../components/Modal/Modal'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Tag } from '../../../components/Tag/Tag'
import { cx } from '../../../lib/cx'
import type { SyncProblem } from '../../../hooks/syncProblem'
import { useI18n } from '../../../i18n/useI18n'
import type { DownloadSpec, FieldChange, SyncData, SyncException } from '../../../services/types/training-ops'
import styles from './Sync.module.css'
import { SyncProblemText } from './SyncProblemText'

export function ColumnGrid({ names, min }: { names: readonly string[]; min: 150 | 200 }) {
  return (
    <div className={cx(styles.columns, styles[`columns${min}`])}>
      {names.map((name, index) => (
        <span key={name} className={styles.column}>
          <span className={styles.columnIndex}>{index + 1}</span>
          <span className={styles.columnName}>{name}</span>
        </span>
      ))}
    </div>
  )
}

export function LinePanel({ change, data, open, onClose }: { change: FieldChange; data: SyncData; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Drawer open={open} onClose={onClose} title={t('Where this value comes from')}>
      <div className={styles.panel}>
        <div>
          <div className={styles.panelId}>{change.externalId}</div>
          <div className={styles.panelField}>{t(change.field)}</div>
        </div>
        <div className={styles.tags}>
          <Tag>{t(change.cause)}</Tag>
          <Tag>{t(change.type)}</Tag>
        </div>
        <ol className={styles.steps}>
          <li className={styles.step}>
            <div className={styles.stepLabel}>{data.previousDirectoryDate ? t('Previous directory, {0}', fmt.date(data.previousDirectoryDate)) : t('Previous directory')}</div>
            <div className={styles.stepValue}>{t(change.before)}</div>
          </li>
          <li className={styles.step}>
            <div className={styles.stepLabel}>{data.hrExportDate ? t('HR export, {0}', fmt.date(data.hrExportDate)) : t('HR export')}</div>
            <div className={styles.stepValue}>{t(change.hr)}</div>
          </li>
          <li className={styles.step}>
            <div className={styles.stepLabel}>{t('Movement or rule applied')}</div>
            <div>{t(change.rule)}</div>
          </li>
          <li className={styles.step}>
            <div className={styles.stepLabel}>{t('New directory')}</div>
            <div className={cx(styles.stepValue, styles.stepFinal)}>{t(change.after)}</div>
          </li>
        </ol>
        {data.referenceDate && <p className={styles.panelNote}>{t('Change Report row · reference date {0}', fmt.date(data.referenceDate))}</p>}
      </div>
    </Drawer>
  )
}

interface DownloadModalProps {
  open: boolean
  title: string
  intro: string
  spec: DownloadSpec
  min: 150 | 200
  width: 600 | 680
  done: boolean
  doneText: string
  busy: boolean
  problem: SyncProblem | null
  onClose: () => void
  onDownload: () => void
}

export function DownloadModal({ open, title, intro, spec, min, width, done, doneText, busy, problem, onClose, onDownload }: DownloadModalProps) {
  const { t, fmt } = useI18n()
  const footer = (
    <>
      <Button kind="out" onClick={onClose}>
        {t('Cancel')}
      </Button>
      <Button busy={busy} onClick={onDownload}>
        <Icon name="download" size={16} strokeWidth={1.6} />
        {t('Download')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={onClose} title={title} width={width} footer={footer}>
      <p className={styles.paragraph}>{intro}</p>
      <ColumnGrid names={spec.columns} min={min} />
      <Facts items={spec.facts.map((f) => ({ label: t(f.label), value: typeof f.value === 'number' ? fmt.integer(f.value) : t(f.value) }))} />
      {problem && <SyncProblemText problem={problem} subject="download" />}
      {done && <OkMessage>{doneText}</OkMessage>}
    </Modal>
  )
}

export function ExceptionModal({ exception, open, onClose }: { exception: SyncException; open: boolean; onClose: () => void }) {
  const { t, fmt } = useI18n()
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t(exception.kind)}
      footer={<Button onClick={onClose}>{t('Close')}</Button>}
    >
      <div className={styles.tags}>
        <Tag>{t('{0} people', fmt.integer(exception.people))}</Tag>
        {exception.status && <Tag tone="warn">{t(exception.status)}</Tag>}
      </div>
      <Stack gap={12}>
        <div>
          <div className={styles.stepLabel}>{t('Rule applied')}</div>
          <div>{t(exception.rule)}</div>
        </div>
        <div>
          <div className={styles.stepLabel}>{t('What happens in the export')}</div>
          <div>{t(exception.outcome)}</div>
        </div>
        <div>
          <div className={styles.stepLabel}>{t('Where it comes from')}</div>
          <div>{t(exception.source)}</div>
        </div>
      </Stack>
    </Modal>
  )
}
