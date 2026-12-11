import type { IconName, IconTone } from '../Icon/Icon'

export type FlowState = 'done' | 'now' | 'locked' | 'no' | 'skip'

export interface FlowItem {
  name: string
  state: FlowState
  who: string
}

export const FLOW_STATES = {
  done: { tone: 'blue', icon: 'check', label: '· Done' },
  now: { tone: 'amber', icon: 'clock', label: '· Now' },
  locked: { tone: 'muted', icon: 'lock', label: '· Locked' },
  no: { tone: 'red', icon: 'cross', label: '· Rejected' },
  skip: { tone: 'muted', icon: 'dash', label: '· Not needed' },
} as const satisfies Record<FlowState, { tone: IconTone; icon: IconName; label: string }>
