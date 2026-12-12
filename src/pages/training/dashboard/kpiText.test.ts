import { describe, expect, it } from 'vitest'
import { panelBigText, tileText } from './kpiText'
import type { Formatter } from '../../../lib/format'
import type { DashboardKpi } from '../../../services/types/training-ops'

const fmt = {} as Formatter
const t = (key: string) => key

const missingRate: DashboardKpi = { key: 'rate', title: 'Implementation rate', unit: 'percent', value: null, how: '', rows: [], source: null, narrative: null }

describe('kpi text', () => {
  it('shows N/A instead of a number when the value is missing', () => {
    expect(tileText(missingRate, fmt, t)).toBe('N/A')
    expect(panelBigText(missingRate, fmt, t)).toBe('N/A')
  })
})
