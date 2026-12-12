import { useState } from 'react'
import { Button } from '../../../components/Button/Button'
import { Icon } from '../../../components/Icon/Icon'
import { Facts } from '../../../components/Layout/Blocks'
import { Modal } from '../../../components/Modal/Modal'
import { OkMessage } from '../../../components/Toast/OkMessage'
import { useAcceptanceReport } from '../../../hooks/useAcceptanceReport'
import { useI18n } from '../../../i18n/useI18n'
import type { AcceptanceData, AcceptanceSummary } from '../../../services/types/training-ops'
import { ColumnGrid } from '../sync/SyncPanels'
import styles from '../sync/Sync.module.css'

interface ReportModalProps {
  open: boolean
  onClose: () => void
  data: AcceptanceData
  summary: AcceptanceSummary
}

export function ReportModal({ open, onClose, data, summary }: ReportModalProps) {
  const { t, fmt } = useI18n()
  const [downloaded, setDownloaded] = useState(false)
  const report = useAcceptanceReport()
  const live = Boolean(data.run)
  const close = () => {
    setDownloaded(false)
    report.reset()
    onClose()
  }
  const download = async () => setDownloaded(live ? await report.download() : true)
  const footer = (
    <>
      <Button kind="out" onClick={close}>
        {t('Cancel')}
      </Button>
      <Button onClick={download} busy={report.busy}>
        <Icon name="download" size={16} strokeWidth={1.6} />
        {t('Download')}
      </Button>
    </>
  )
  return (
    <Modal open={open} onClose={close} title={t('Download the test report')} width={560} footer={footer}>
      <p className={styles.paragraph}>
        {data.run
          ? t('One row for every acceptance case, {0} in total, from the run of {1} in {2}.', summary.total, fmt.date(data.evaluatedOn), data.run.environment)
          : t('One row for every acceptance case, {0} in total. The case results are sample results from the test copy of {1}.', summary.total, fmt.date(data.evaluatedOn))}
      </p>
      {!live && <ColumnGrid names={data.reportColumns} min={150} />}
      <Facts
        items={[
          { label: t('Passed'), value: summary.passed },
          { label: t('Failed'), value: summary.failed },
          { label: t('Not executed'), value: summary.notExecuted },
          { label: t('Format'), value: 'CSV' },
        ]}
      />
      {downloaded && <OkMessage>{t('Test report downloaded.')}</OkMessage>}
      {report.failed && <p role="alert">{t('The test report could not be downloaded.')}</p>}
    </Modal>
  )
}
