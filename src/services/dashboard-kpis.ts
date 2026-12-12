import type { KpiKey } from './types/training-ops'

export interface KpiDefinition {
  title: string
  how: string
}

export const KPI_DEFINITIONS: Record<KpiKey, KpiDefinition> = {
  req: { title: 'Training requests', how: 'Requests created in the interval.' },
  impl: { title: 'Implemented trainings', how: 'Approved requests whose linked activity shows progress, completion or hours.' },
  rate: { title: 'Implementation rate', how: 'Implemented / approved requests created in the interval × 100.' },
  hours: { title: 'Total training hours', how: 'Sum of observed hours of active people, activity dated in the interval. Estimated durations are never added.' },
  avg: { title: 'Average training hours', how: 'Total observed hours / active people, including people with no activity.' },
  dist: { title: 'Distinct courses', how: 'Courses with at least one dated record in the interval, each counted once.' },
  part: { title: 'Individual participations', how: 'Distinct pairs of person and course in the interval.' },
  status: { title: 'Training status', how: 'Activity records in the interval, each in one status.' },
  comp: { title: 'Compliance rate, employees', how: '(Compliant + At Risk) / employees whose status can be determined × 100. At Risk counts as compliant.' },
}
