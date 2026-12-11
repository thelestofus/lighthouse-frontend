import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { textSortValue } from '../../lib/sort'
import { DataTable } from './DataTable'
import { useTableState } from './useTableState'
import type { Column } from './types'

interface Person {
  id: string
  name: string
  unit: string
  hours: number | null
}

const PEOPLE: Person[] = [
  { id: 'p1', name: 'Ana Reis', unit: 'Risk', hours: 4 },
  { id: 'p2', name: 'Bruno Costa', unit: 'Audit', hours: null },
  { id: 'p3', name: 'Carla Dias', unit: 'Risk', hours: 2 },
  { id: 'p4', name: 'Diogo Lima', unit: 'Audit', hours: 9 },
  { id: 'p5', name: 'Eva Nunes', unit: 'Risk', hours: null },
]

const COLUMNS: Column<Person>[] = [
  { id: 'name', label: 'Person', render: (row) => row.name, sortValue: (row) => textSortValue(row.name) },
  { id: 'unit', label: 'Unit', render: (row) => row.unit, sortValue: (row) => textSortValue(row.unit) },
  { id: 'hours', label: 'Hours', align: 'right', numeric: true, render: (row) => row.hours ?? '', sortValue: (row) => row.hours },
]

const FILTERS = [
  {
    id: 'unit',
    label: 'Unit',
    allLabel: 'All units',
    options: [
      { value: 'Risk', label: 'Risk' },
      { value: 'Audit', label: 'Audit' },
    ],
  },
]

function Harness({ pageSize = 10, sortKey }: { pageSize?: number; sortKey?: string }) {
  const table = useTableState(PEOPLE, {
    columns: COLUMNS,
    searchKeys: ['name', 'unit'],
    filters: [{ id: 'unit', value: (row) => row.unit }],
    pageSize,
    sortKey,
  })
  return (
    <>
      <DataTable table={table} columns={COLUMNS} filters={FILTERS} caption="People" searchPlaceholder="Search people" selectable />
      <p>{`${table.selectedCount} selected`}</p>
    </>
  )
}

function bodyNames(): string[] {
  const rows = screen.getAllByRole('row').slice(1)
  return rows.map((row) => within(row).getAllByRole('rowheader')[0]?.textContent ?? '')
}

describe('DataTable', () => {
  it('shows every row and the pager summary', async () => {
    await renderWithProviders(<Harness />)
    expect(bodyNames()).toEqual(['Ana Reis', 'Bruno Costa', 'Carla Dias', 'Diogo Lima', 'Eva Nunes'])
    expect(screen.getByText('Showing 1–5 of 5')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
  })

  it('searches case-insensitively and clears the search', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.type(screen.getByRole('combobox', { name: 'Search people' }), 'CARLA')
    expect(bodyNames()).toEqual(['Carla Dias'])
    await user.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(bodyNames()).toHaveLength(5)
  })

  it('suggests matching values and picking one sets the query', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.type(screen.getByRole('combobox', { name: 'Search people' }), 'dia')
    await user.click(screen.getByRole('button', { name: 'Carla Dias' }))
    expect(screen.getByRole('combobox', { name: 'Search people' })).toHaveValue('Carla Dias')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(bodyNames()).toEqual(['Carla Dias'])
  })

  it('filters by exact value and clears all filters', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.selectOptions(screen.getByLabelText('Unit'), 'Audit')
    expect(bodyNames()).toEqual(['Bruno Costa', 'Diogo Lima'])
    await user.click(screen.getByRole('button', { name: 'Clear' }))
    expect(bodyNames()).toHaveLength(5)
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument()
  })

  it('sorts ascending then descending keeping empty values last', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    const header = screen.getByRole('columnheader', { name: 'Hours' })
    expect(header).toHaveAttribute('aria-sort', 'none')
    await user.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'ascending')
    expect(bodyNames()).toEqual(['Carla Dias', 'Ana Reis', 'Diogo Lima', 'Bruno Costa', 'Eva Nunes'])
    await user.click(within(header).getByRole('button'))
    expect(header).toHaveAttribute('aria-sort', 'descending')
    expect(bodyNames()).toEqual(['Diogo Lima', 'Ana Reis', 'Carla Dias', 'Bruno Costa', 'Eva Nunes'])
  })

  it('pages through rows and disables the edges', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness pageSize={2} />)
    expect(bodyNames()).toEqual(['Ana Reis', 'Bruno Costa'])
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(bodyNames()).toEqual(['Carla Dias', 'Diogo Lima'])
    expect(screen.getByText('Showing 3–4 of 5')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(bodyNames()).toEqual(['Eva Nunes'])
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument()
  })

  it('selects rows and the whole page', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness pageSize={2} />)
    const rows = screen.getAllByRole('row')
    await user.click(within(rows[1]).getByRole('checkbox', { name: 'Select row' }))
    expect(screen.getByText('1 selected')).toBeInTheDocument()
    const all = screen.getByRole('checkbox', { name: 'Select all on this page' })
    expect(all).not.toBeChecked()
    await user.click(all)
    expect(all).toBeChecked()
    expect(screen.getByText('2 selected')).toBeInTheDocument()
    await user.click(all)
    expect(screen.getByText('0 selected')).toBeInTheDocument()
  })

  it('shows the empty state and recovers from it', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.type(screen.getByRole('combobox', { name: 'Search people' }), 'zzz')
    expect(screen.getByText('No results')).toBeInTheDocument()
    expect(screen.getByText('Try another search or clear the filters.')).toBeInTheDocument()
    expect(screen.queryByText(/^Showing/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear search and filters' }))
    expect(bodyNames()).toHaveLength(5)
  })
})
