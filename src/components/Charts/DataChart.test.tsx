import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import type { AnswerChart as Chart } from '../../services/types/ask'
import { DataChart } from './DataChart'

const runtime = vi.hoisted(() => {
  const instance = { setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() }
  return { instance, init: vi.fn(() => instance), fail: false }
})
const download = vi.hoisted(() => ({ saveBlob: vi.fn() }))

vi.mock('./echartsRuntime', () => {
  if (runtime.fail) throw new Error('chunk failed')
  return { init: runtime.init }
})
vi.mock('../../lib/fileDownload', () => download)

function chart(change: Partial<Chart> = {}): Chart {
  return { id: 'c1', type: 'bar', title: 'Overdue by unit', unit: 'count', x: 'unit', y: ['overdue'], series: null, columns: ['unit', 'overdue'], rows: [['Sales', 3], ['IT', '12']], truncated: false, ...change }
}

beforeEach(() => {
  vi.clearAllMocks()
  runtime.fail = false
})

describe('DataChart', () => {
  it('loads the chart runtime, draws with the SVG renderer and names the figure', async () => {
    await renderWithProviders(<DataChart chart={chart()} />, { role: 'Manager' })
    const figure = screen.getByRole('figure', { name: 'Overdue by unit' })
    const canvas = within(figure).getByRole('img', { name: 'Chart: Overdue by unit' })
    await waitFor(() => expect(runtime.instance.setOption).toHaveBeenCalledTimes(1))
    expect(runtime.init).toHaveBeenCalledWith(canvas, undefined, { renderer: 'svg' })
    const [option, notMerge] = runtime.instance.setOption.mock.calls[0] as [{ yAxis: { data: string[] } }, boolean]
    expect(option.yAxis.data).toEqual(['Sales', 'IT'])
    expect(notMerge).toBe(true)
  })

  it('redraws with the new colors when the theme changes', async () => {
    await renderWithProviders(<DataChart chart={chart()} />, { role: 'Manager' })
    await waitFor(() => expect(runtime.instance.setOption).toHaveBeenCalledTimes(1))
    document.documentElement.dataset.theme = 'dark'
    await waitFor(() => expect(runtime.instance.setOption).toHaveBeenCalledTimes(2))
    delete document.documentElement.dataset.theme
    await waitFor(() => expect(runtime.instance.setOption).toHaveBeenCalledTimes(3))
  })

  it('shows and hides the data table with formatted values', async () => {
    await renderWithProviders(<DataChart chart={chart({ unit: 'hours', rows: [['Sales', 1.5], ['IT', null]] })} />, { role: 'Manager' })
    expect(screen.queryByRole('table')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Show data table' }))
    const table = screen.getByRole('table', { name: 'Overdue by unit' })
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['unit', 'overdue'])
    expect(within(table).getAllByRole('row').slice(1).map((row) => row.textContent)).toEqual(['Sales1 h 30 min', 'IT—'])
    expect(screen.getByRole('button', { name: 'Hide data table' })).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Hide data table' }))
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('exports the raw rows as CSV', async () => {
    await renderWithProviders(<DataChart chart={chart({ rows: [['Sales, Lisbon', 3]] })} />, { role: 'Manager' })
    await userEvent.click(screen.getByRole('button', { name: 'Export CSV' }))
    expect(download.saveBlob).toHaveBeenCalledTimes(1)
    const [blob, name] = download.saveBlob.mock.calls[0] as [Blob, string]
    expect(name).toBe('lighthouse-chart.csv')
    expect(await blob.text()).toBe('unit,overdue\r\n"Sales, Lisbon",3\r\n')
  })

  it('shows the note under the title', async () => {
    await renderWithProviders(<DataChart chart={chart({ note: 'Requests sent in 2026' })} />, { role: 'Manager' })
    expect(screen.getByText('Requests sent in 2026')).toBeInTheDocument()
  })

  it('says when the rows were cut', async () => {
    await renderWithProviders(<DataChart chart={chart({ truncated: true })} />, { role: 'Manager' })
    expect(screen.getByText('Showing the first 2 rows of a longer result.')).toBeInTheDocument()
  })

  it('shows headline numbers as tiles without loading the chart runtime', async () => {
    await renderWithProviders(<DataChart chart={chart({ type: 'kpi', unit: 'percent', x: 'label', columns: ['label', 'value'], y: ['value'], rows: [['Compliance', 87.5], ['COMPLIANT', 40]] })} />, { role: 'Manager' })
    expect(screen.getByText('Compliance')).toBeInTheDocument()
    expect(screen.getByText('87.5%')).toBeInTheDocument()
    expect(screen.getByText('Compliant')).toBeInTheDocument()
    expect(screen.queryByRole('img')).toBeNull()
    expect(runtime.init).not.toHaveBeenCalled()
  })

  it('falls back to the table when the flow loops', async () => {
    await renderWithProviders(<DataChart chart={chart({ type: 'sankey', x: 'from', series: 'to', columns: ['from', 'to', 'people'], y: ['people'], rows: [['A', 'B', 1], ['B', 'A', 1]] })} />, { role: 'Manager' })
    expect(screen.getByRole('status')).toHaveTextContent('This chart could not be drawn. The data is shown as a table.')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /data table/ })).toBeNull()
    expect(runtime.init).not.toHaveBeenCalled()
  })

  it('falls back to the table when drawing fails', async () => {
    runtime.instance.setOption.mockImplementationOnce(() => {
      throw new Error('bad option')
    })
    await renderWithProviders(<DataChart chart={chart()} />, { role: 'Manager' })
    expect(await screen.findByRole('status')).toHaveTextContent('This chart could not be drawn.')
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(runtime.instance.dispose).toHaveBeenCalled()
  })

  it('translates known titles, notes and fixed labels and keeps written ones as they are', async () => {
    await renderWithProviders(<DataChart chart={chart({ title: 'Courses by duration', note: 'Requests by month', x: 'band', columns: ['band', 'courses'], y: ['courses'], rows: [['No duration', 3], ['Leadership', 2]] })} />, { role: 'Training', lang: 'pt' })
    expect(screen.getByRole('figure', { name: 'Cursos por duração' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Gráfico: Cursos por duração' })).toBeInTheDocument()
    expect(screen.getByText('Pedidos por mês')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar tabela de dados' }))
    expect(within(screen.getByRole('table', { name: 'Cursos por duração' })).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual(['Sem duração', 'Leadership'])
  })

  it('keeps a title written by the assistant exactly as written', async () => {
    await renderWithProviders(<DataChart chart={chart({ title: 'Custo de 1.234 EUR por unidade', note: 'Pedidos de 2026' })} />, { role: 'Manager', lang: 'pt' })
    expect(screen.getByRole('figure', { name: 'Custo de 1.234 EUR por unidade' })).toBeInTheDocument()
    expect(screen.getByText('Pedidos de 2026')).toBeInTheDocument()
  })

  it('translates headline labels given as columns', async () => {
    await renderWithProviders(<DataChart chart={chart({ type: 'kpi', x: 'scope', columns: ['scope', 'People', 'COMPLIANT'], y: ['People', 'COMPLIANT'], rows: [['all', 1250, 96]] })} />, { role: 'Training', lang: 'pt' })
    expect(screen.getByText('Pessoas')).toBeInTheDocument()
    expect(screen.getByText('Conforme')).toBeInTheDocument()
    expect(screen.getByText('1.250')).toBeInTheDocument()
  })

  it('translates status labels in Portuguese', async () => {
    await renderWithProviders(<DataChart chart={chart({ x: 'state', columns: ['state', 'people'], y: ['people'], rows: [['NON_COMPLIANT', 3]] })} />, { role: 'Manager', lang: 'pt' })
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar tabela de dados' }))
    expect(within(screen.getByRole('table')).getAllByRole('row')[1]).toHaveTextContent('Não Conforme3')
  })
})
