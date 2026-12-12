import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../../test/render'
import { KpiTraceSection } from './KpiTraceSection'

const FILE = 'KLx360_Employee_ 18 Nov 2026 15_15.xlsx'

function record(id: string, inNumerator: boolean, sources: { fileName: string; rowNumber: number }[]) {
  return { type: 'PERSON', id, courseId: null, status: inNumerator ? 'Compliant' : 'Non-Compliant', inNumerator, hours: null, date: null, sources }
}

const trace = {
  kpi: 'EMPLOYEE_RATE',
  value: 66.67,
  numerator: 2,
  denominator: 3,
  records: {
    totalItems: 3,
    items: [
      record('a', true, [{ fileName: FILE, rowNumber: 10 }]),
      record('b', true, [{ fileName: FILE, rowNumber: 11 }, { fileName: 'Employee_Movements.csv', rowNumber: 4 }]),
      record('c', false, [{ fileName: FILE, rowNumber: 12 }]),
    ],
  },
}

let calls: string[]

beforeEach(() => {
  calls = []
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string) => {
      calls.push(path)
      return new Response(JSON.stringify(trace), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('KpiTraceSection', () => {
  it('says how many records count in the numerator, in line with the trace numbers', async () => {
    await renderWithProviders(<KpiTraceSection kpi="EMPLOYEE_RATE" scope={null} />)
    expect(await screen.findByText('2 of 3 records count in the numerator')).toBeInTheDocument()
    expect(calls).toEqual(['/api/compliance/kpis/EMPLOYEE_RATE/trace?page=0&size=10'])
    expect(screen.getAllByText('Counts in the numerator')).toHaveLength(2)
    expect(screen.getAllByText('Does not count in the numerator')).toHaveLength(1)
  })

  it('shows every source file and row of a record', async () => {
    await renderWithProviders(<KpiTraceSection kpi="EMPLOYEE_RATE" scope={null} />)
    const rows = await screen.findAllByRole('listitem')
    expect(within(rows[1]).getByText(`${FILE}, row 11`)).toBeInTheDocument()
    expect(within(rows[1]).getByText('Employee_Movements.csv, row 4')).toBeInTheDocument()
    expect(within(rows[2]).getByText('Does not count in the numerator')).toBeInTheDocument()
  })
})
