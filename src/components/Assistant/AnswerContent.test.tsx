import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { AnswerContent } from './AnswerContent'

vi.mock('../Charts/echartsRuntime', () => ({ init: () => ({ setOption: () => undefined, resize: () => undefined, dispose: () => undefined }) }))

vi.mock('../../services/team', () => ({
  getTeamData: () =>
    Promise.resolve({
      rows: [
        { id: 'p-1', name: 'Gonçalo Gomes' },
        { id: 'p-2', name: 'Leonor Iglesias' },
      ],
    }),
}))

const ANSWER = [
  'Goncalo Gomes tem mais formações em atraso.',
  '| Pessoa | Em atraso |',
  '| --- | --- |',
  '| Leonor Iglesias | 10 |',
  '| Pessoa externa | 9 |',
]

describe('AnswerContent', () => {
  it('links the people a manager can open, in text and in table rows', async () => {
    await renderWithProviders(<AnswerContent lines={ANSWER} />, { role: 'Manager' })

    expect(await screen.findByRole('link', { name: 'Open Gonçalo Gomes' })).toHaveAttribute('href', '/manager/team/p-1')
    expect(screen.getByRole('link', { name: 'Open Leonor Iglesias' })).toHaveAttribute('href', '/manager/team/p-2')
    expect(screen.getByText('Pessoa externa').closest('a')).toBeNull()
  })

  it('links nobody for a role without people pages', async () => {
    await renderWithProviders(<AnswerContent lines={ANSWER} />, { role: 'Finance' })

    expect(await screen.findByText('Goncalo Gomes tem mais formações em atraso.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Open Gonçalo Gomes' })).toBeNull()
  })

  it('makes a row with a new-style request id open that request', async () => {
    const lines = ['REQ-CUS3O3X6 costs 1,200 EUR.', '| Request | Course | Cost |', '| --- | --- | --- |', '| REQ-CUS3O3X6 | Advanced Risk Management Certification | 1,200 EUR |']
    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Employee' })

    const links = await screen.findAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toContain('/employee/requests/REQ-CUS3O3X6')
  })

  it('makes certification rows open the certification for Training and leaves them plain for Finance', async () => {
    const lines = ['| Certification | Name | Expires |', '| --- | --- | --- |', '| CRT-PSPHVYG4 | kdmwqldqw | 2026-12-19 |', '| CERT005 | Synthetic Professional Certificate | 2026-12-20 |']
    const view = await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Training' })

    const links = await screen.findAllByRole('link', { name: /Open certification/ })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/training/certifications/CRT-PSPHVYG4', '/training/certifications/CERT005'])
    view.unmount()

    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Finance' })
    expect(screen.getByText('CERT005')).toBeInTheDocument()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('makes a course row open the course even when the id shares the cell with the title', async () => {
    const lines = ['| Course | Duration | Deadline | State |', '| --- | --- | --- | --- |', "| C00012 L'Ethique & Vous – Ethics & You | 15 min | 2024-10-31 | OVERDUE |"]
    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Employee' })

    await screen.findByRole('link', { name: 'Open course C00012' })
    const rowLinks = document.querySelectorAll('tbody tr a[href="/employee/catalogue/C00012"]')
    expect(rowLinks).toHaveLength(2)
  })

  it('opens any course id in the Course column, but never a title', async () => {
    const lines = ['| Course | Title | Provider | Cost | Active |', '| --- | --- | --- | --- | --- |', '| DEMO-PAID-01 | Advanced Risk Management Certification | External Academy | 1200 EUR | Yes |', '| PowerBI | Power BI basics | Internal | 0 EUR | Yes |']
    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Training' })

    expect(await screen.findByRole('link', { name: 'Open course DEMO-PAID-01' })).toHaveAttribute('href', '/training/catalogue/DEMO-PAID-01')
    expect(screen.queryByRole('link', { name: /PowerBI|Advanced Risk/ })).toBeNull()
    expect(document.querySelectorAll('tbody tr')[1]?.querySelector('a')).toBeNull()
  })

  it('opens a certification obligation listed under Course as the certification', async () => {
    const lines = ['| Course | Title | Type |', '| --- | --- | --- |', '| CERT055 | CERT055 | CERTIFICATION |']
    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Employee' })

    await screen.findAllByRole('link', { name: 'Open certification CERT055' })
    const hrefs = [...document.querySelectorAll('tbody tr a')].map((link) => link.getAttribute('href'))
    expect(new Set(hrefs)).toEqual(new Set(['/employee/certifications/CERT055']))
  })

  it('opens the request of a request row even when it also names a course', async () => {
    const lines = ['| Request | Course | Cost |', '| --- | --- | --- |', '| R010 | C00175 | 150 EUR |']
    await renderWithProviders(<AnswerContent lines={lines} />, { role: 'Training' })

    await screen.findByRole('link', { name: 'Open request R010' })
    expect(document.querySelectorAll('tbody tr a[aria-hidden="true"]')[0]).toHaveAttribute('href', '/training/approvals/R010')
  })

  it('places referenced charts at their marker, skips unknown markers and adds the other charts after the text', async () => {
    const chart = (id: string, title: string) => ({ id, type: 'bar' as const, title, unit: 'count' as const, x: 'unit', y: ['overdue'], series: null, columns: ['unit', 'overdue'], rows: [['Sales', 3]], truncated: false })
    await renderWithProviders(<AnswerContent lines={['Intro.', '[[chart:c2]]', '[[chart:c9]]', 'Outro.']} charts={[chart('c1', 'Unplaced'), chart('c2', 'Placed')]} />, { role: 'Manager' })
    const figures = screen.getAllByRole('figure')
    expect(figures).toEqual([screen.getByRole('figure', { name: 'Placed' }), screen.getByRole('figure', { name: 'Unplaced' })])
    expect(screen.getByText('Intro.').compareDocumentPosition(figures[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(figures[0].compareDocumentPosition(screen.getByText('Outro.')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByText('Outro.').compareDocumentPosition(figures[1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByText('[[chart:c9]]')).toBeNull()
  })
})
