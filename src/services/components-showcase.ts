import type { StateKey } from '../components/StateBadge/StateBadge'
import type { FlowState } from '../components/Flow/flowStates'
import { dataSource, fromFixture } from './client'

export type SwatchTone = 'ink' | 'muted' | 'teal' | 'tealHover' | 'navBg' | 'border' | 'line' | 'numUnderline' | 'red' | 'amber' | 'blue'
export type TypeStyle = 'headline' | 'subline' | 'section' | 'body' | 'small'

export interface Swatch {
  name: string
  tone: SwatchTone
  label: string
}

export interface ShowcasePerson {
  id: string
  name: string
  state: StateKey
  oldestDeadline: string | null
}

export interface ComponentsShowcase {
  colours: Swatch[]
  stateColours: Swatch[]
  stateGroups: { title: string; states: StateKey[] }[]
  typeScale: { label: string; style: TypeStyle; sample: string }[]
  evidence: { rows: { title: string; hours: number }[]; catalogueFile: string; catalogueRows: number[]; referenceDate: string }
  steps: { name: string; state: FlowState; who: string }[]
  path: { title: string; percent: number; label: string; modules: { title: string; done: boolean }[] }
  people: ShowcasePerson[]
  providers: { value: string; label: string }[]
  attachment: { name: string; meta: string }
  certificate: { kind: string; title: string; person: string; issuer: string; obtained: string; expires: string }
  history: { when: string; who: string; what: string; state: StateKey }[]
}

export function getComponentsShowcase(): Promise<ComponentsShowcase> {
  if (dataSource() === 'api') return Promise.reject(new Error('The components showcase is not available with live data'))
  return fromFixture<ComponentsShowcase>(() => import('./fixtures/system/components.json') as Promise<{ default: ComponentsShowcase }>)
}
