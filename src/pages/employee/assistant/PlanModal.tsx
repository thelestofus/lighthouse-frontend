import { Button } from '../../../components/Button/Button'
import { Lines } from '../../../components/Layout/Blocks'
import { Modal } from '../../../components/Modal/Modal'
import { NumButton } from '../../../components/NumButton/NumButton'
import { useI18n } from '../../../i18n/useI18n'
import type { PlanItem, PlanProposal } from '../../../services/types/employee-learning'
import styles from './Assistant.module.css'

export interface PlanModalProps {
  open: boolean
  plan: PlanProposal
  items: readonly PlanItem[]
  onOpenHours: () => void
  onClose: () => void
  onConfirm: () => void
}

export function PlanModal({ open, plan, items, onOpenHours, onClose, onConfirm }: PlanModalProps) {
  const { t, tr, fmt } = useI18n()
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('Add {0} trainings to your plan?', plan.courseIds.length)}
      footer={
        <>
          <Button kind="out" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button onClick={onConfirm}>{t('Add to plan')}</Button>
        </>
      }
    >
      <p className={styles.modalText}>{tr('They are the fastest way back to compliance: {0} in total.', <NumButton onClick={onOpenHours}>{fmt.duration(plan.totalHours)}</NumButton>)}</p>
      <Lines
        items={items.map((item, index) => ({ label: `${index + 1}. ${item.title}`, value: <span className={styles.nowrap}>{fmt.duration(item.hours)}</span> }))}
      />
      <p className={styles.modalNote}>{t('They stay mandatory with the same due date, {0}. Nothing else changes.', fmt.date(plan.dueDate))}</p>
    </Modal>
  )
}
