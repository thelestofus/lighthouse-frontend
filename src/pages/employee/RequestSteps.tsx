import { Steps } from '../../components/Flow/Steps'
import type { FlowItem, FlowState } from '../../components/Flow/flowStates'
import { useI18n } from '../../i18n/useI18n'
import type { RequestStep, StepStatus } from '../../services/types/employee-records'

const FLOW: Record<StepStatus, FlowState> = { done: 'done', now: 'now', locked: 'locked', rejected: 'no', skip: 'skip' }

export function RequestSteps({ steps }: { steps: readonly RequestStep[] }) {
  const { t, fmt } = useI18n()
  const who = (step: RequestStep): string => {
    if (step.status === 'done') return `${step.actor ?? ''} · ${fmt.date(step.date ?? '')}`
    if (step.status === 'now') return t('Waiting since {0}', fmt.date(step.date ?? ''))
    return t('Not needed, the request is free')
  }
  const items: FlowItem[] = steps.map((step) => ({ name: t(step.role), state: FLOW[step.status], who: who(step) }))
  return <Steps items={items} />
}
