import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Report, ReportId, ReportRange } from '../services/types/analytics'
import { useAnalyticsReports } from './useAnalyticsReports'

const service = vi.hoisted(() => ({ loadReports: vi.fn() }))
vi.mock('../services/analytics-reports', () => service)

const report: Report = { id: 'catalogue', title: 'Course catalogue', description: '', dataAsOf: null, from: null, to: null, charts: [] }
const ids: readonly ReportId[] = ['catalogue']
const initialProps: { range: ReportRange | null } = { range: null }

beforeEach(() => {
  service.loadReports.mockReset()
  service.loadReports.mockResolvedValue([report])
})

describe('useAnalyticsReports', () => {
  it('loads the reports once per period and again when the period changes', async () => {
    const { result, rerender } = renderHook(({ range }: { range: ReportRange | null }) => useAnalyticsReports(ids, range), { initialProps })
    await waitFor(() => expect(result.current.phase).toBe('ready'))
    expect(result.current.data).toEqual([report])
    rerender({ range: null })
    expect(service.loadReports).toHaveBeenCalledTimes(1)
    rerender({ range: { from: '2026-09-14', to: '2026-12-12' } })
    await waitFor(() => expect(service.loadReports).toHaveBeenCalledTimes(2))
    expect(service.loadReports).toHaveBeenLastCalledWith(ids, { from: '2026-09-14', to: '2026-12-12' })
  })
})
