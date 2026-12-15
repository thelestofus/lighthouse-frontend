import type { I18n } from '../../i18n/context'
import { CHART_LABELS, TERMS } from '../../lib/answerTerms'
import { isStateKey, STATES } from '../StateBadge/StateBadge'
import type { StateKey, StateTone } from '../StateBadge/StateBadge'
import type { ChartText, StatusTone } from '../../lib/chartOptions'
import type { ChartUnit } from '../../services/types/ask'

const NO_VALUE = '—'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?$/
const TONES: Record<StateTone, StatusTone> = { blue: 'good', amber: 'warning', red: 'bad', muted: 'neutral', ink: 'active' }
const CURRENCY = 'EUR'

function stateOf(key: string): StateKey | null {
  if (isStateKey(key)) return key
  return TERMS[key]?.state ?? null
}

function digits(value: number): number {
  if (Number.isInteger(value)) return 0
  return Math.abs(value) < 10 ? 2 : 1
}

export function chartText({ t, fmt }: Pick<I18n, 't' | 'fmt'>, unit: ChartUnit): ChartText {
  const format = (value: number, axis: boolean): string => {
    if (unit === 'percent') return fmt.percent(value, Number.isInteger(value) ? 0 : 1)
    if (unit === 'currency') return fmt.money(value, CURRENCY)
    if (unit === 'hours') return axis ? `${fmt.number(value, digits(value))} h` : fmt.duration(value)
    return fmt.number(value, digits(value))
  }
  return {
    label: (key) => {
      const state = stateOf(key)
      if (state) return t(state)
      if (TERMS[key]) return t(TERMS[key].label)
      if (CHART_LABELS.has(key)) return t(key)
      if (ISO_DATE.test(key)) return fmt.date(key)
      return key === '' ? NO_VALUE : key
    },
    value: (value) => (value === null ? NO_VALUE : format(value, false)),
    axis: (value) => format(value, true),
    number: (value) => fmt.number(value, digits(value)),
    share: (part) => fmt.percent(part * 100, 0),
    status: (key) => {
      const state = stateOf(key)
      return state ? TONES[STATES[state][0]] : null
    },
  }
}
