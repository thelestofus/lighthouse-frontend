import { paths } from '../../../app/paths'
import { ButtonLink } from '../../../components/Button/Button'
import { Attachment } from '../../../components/Files/Attachment'
import { History } from '../../../components/Flow/History'
import { Facts } from '../../../components/Layout/Blocks'
import { Section } from '../../../components/Layout/Section'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import type { AcceptanceDetailBody } from '../../../services/types/training-ops'
import styles from './AcceptanceDetail.module.css'

interface BodyProps {
  detail: AcceptanceDetailBody
  onView: (id: 'report' | 'changes') => void
  onDownload: () => void
}

export function AcceptanceMain({ detail, onView, onDownload }: BodyProps) {
  const { t, fmt } = useI18n()
  const when = (date: string, time: string | null) => (time ? `${fmt.date(date)} ${time}` : fmt.date(date))
  return (
    <>
      <Section title={t('Given, When, Then')} note={t('From the functional design, AT03 mandatory acceptance test')}>
        <>
          <div className={styles.gwtRow}>
            <b className={styles.gwtLabel}>{t('Given')}</b>
            <span>{t(detail.given)}</span>
          </div>
          <div className={styles.gwtRow}>
            <b className={styles.gwtLabel}>{t('When')}</b>
            <span>{t(detail.when)}</span>
          </div>
          <div className={styles.gwtRow}>
            <b className={styles.gwtLabel}>{t('Then')}</b>
            <ul className={styles.bullets}>
              {detail.then.map((line) => (
                <li key={line}>{t(line)}</li>
              ))}
            </ul>
          </div>
        </>
      </Section>
      <Section title={t('Observed outcome')}>
        <p className={styles.text}>{t(detail.outcome.summary)}</p>
        <Facts
          items={[
            { label: t('Directory file'), value: t(detail.outcome.directoryFile) },
            { label: t('Change Report'), value: t(detail.outcome.changeReport) },
            { label: t('Exceptions'), value: t(detail.outcome.exceptions) },
            { label: t('Result'), value: <StateBadge state="Failed" /> },
          ]}
        />
      </Section>
      <Section title={t('Why it failed')}>
        <div className={styles.reason}>
          <StateBadge state="Failed" label={t(detail.failure.title)} />
          <p className={styles.text}>{t(detail.failure.paragraphs[0])}</p>
          <p className={styles.muted}>{t(detail.failure.paragraphs[1])}</p>
          <div>
            <ButtonLink to={paths.training.sync} kind="out" size="sm">
              {t('See the exception in IFCAM sync')}
            </ButtonLink>
          </div>
        </div>
      </Section>
      <Section title={t('Evidence')}>
        <>
          {detail.evidence.map((file) => (
            <Attachment key={file.id} kind="csv" name={file.name} meta={t(file.meta)} onView={() => onView(file.id)} onDownload={onDownload} />
          ))}
        </>
      </Section>
      <Section title={t('History of runs')}>
        <History items={detail.history.map((item) => ({ when: when(item.date, item.time), who: t(item.who), what: t(item.what), state: item.state }))} />
      </Section>
    </>
  )
}
