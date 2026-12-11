import { Row, Rows, VisuallyHidden } from '../../../components/Layout/Blocks'
import { NumButton } from '../../../components/NumButton/NumButton'
import { StateBadge } from '../../../components/StateBadge/StateBadge'
import { useI18n } from '../../../i18n/useI18n'
import { cx } from '../../../lib/cx'
import type { RulePreview } from '../../../services/types/training-ops'
import styles from './Rules.module.css'

interface ChangePreviewProps {
  preview: RulePreview
  comparedOn: string
  onOpenEvidence: () => void
}

function AffectedList({ preview }: { preview: RulePreview }) {
  const { t, fmt } = useI18n()
  return (
    <Rows>
      {preview.affected.map((item) => (
        <Row key={item.courseId}>
          <div className={styles.affectedMain}>
            <div className={styles.affectedName}>{item.person}</div>
            <div className={styles.affectedMeta}>{t(`${item.course} · due ${fmt.date(item.due)}`)}</div>
          </div>
          <span className={styles.transition}>
            <StateBadge state="At Risk" />
            <span aria-hidden="true" className={styles.arrowGlyph}>
              →
            </span>
            <VisuallyHidden>{t('becomes')}</VisuallyHidden>
            <StateBadge state="Non-Compliant" />
          </span>
        </Row>
      ))}
    </Rows>
  )
}

export function ChangePreview({ preview, comparedOn, onOpenEvidence }: ChangePreviewProps) {
  const { t, fmt } = useI18n()
  const comparedWith = fmt.date(comparedOn)
  const becomesNonCompliant = preview.becomeNonCompliant > 0
  const rate = fmt.percent(preview.employeeRate)
  const sentence = becomesNonCompliant
    ? t('were due on {0} and become Non-Compliant. {1} more become At Risk.', comparedWith, preview.becomeAtRisk)
    : t('enter their warning window and become At Risk. Nobody becomes Non-Compliant.')
  const detail = becomesNonCompliant
    ? t('All {0} belong to people who were already Non-Compliant, so the employee rate stays {1}. {2} people move from Compliant to At Risk.', preview.becomeNonCompliant, rate, preview.peopleToAtRisk)
    : t('{0} people move from Compliant to At Risk. The employee rate stays {1}.', preview.peopleToAtRisk, rate)
  return (
    <div className={cx(styles.preview, preview.affected.length > 0 ? styles.previewLong : styles.previewShort)}>
      <div className={styles.comparedWith}>{t('Compared with {0}', comparedWith)}</div>
      <p className={styles.headline}>
        <NumButton onClick={onOpenEvidence}>{t('{0} obligations', becomesNonCompliant ? preview.becomeNonCompliant : preview.becomeAtRisk)}</NumButton>
        {` ${sentence}`}
      </p>
      <p className={styles.detail}>{detail}</p>
      {preview.affected.length > 0 && <AffectedList preview={preview} />}
      {preview.moreAffected > 0 && <div className={styles.more}>{t('and {0} more', preview.moreAffected)}</div>}
    </div>
  )
}
