import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Resource } from '../../hooks/useResource'
import type { BriefRecords, BriefSubject } from '../../services/approval-brief'
import type { ApprovalBrief } from '../../services/types/insights'
import { renderWithProviders } from '../../test/render'
import { LiveBrief } from './LiveBrief'

const SUBJECT: BriefSubject = {
  requestId: 'R088',
  personId: 'vasco.henriques',
  person: 'Vasco Henriques',
  courseId: 'C00295',
  course: 'SQL Essential Training',
  provider: 'LinkedIn',
  costEur: 150,
  sent: '2026-11-20',
  justification: 'Synthetic professional development request',
}

const RECORDS: BriefRecords = {
  cataloguePriceEur: 0,
  obligation: { kind: 'Mandatory', dueDate: '2027-02-01', completedOn: null },
  otherRequests: [],
  candidates: [{ id: 'C00073', title: 'SQL for Data Analysis', provider: 'LinkedIn', category: 'Data', durationHours: 2 }],
}

const NOTE = 'The decision is yours. The brief only restates what the data says.'

function resource(phase: Resource<ApprovalBrief | null>['phase'], data: ApprovalBrief | null = null): Resource<ApprovalBrief | null> {
  return { phase, data: data ?? undefined, error: phase === 'error' ? new Error('unavailable') : undefined, refreshing: false, reload: () => undefined }
}

describe('LiveBrief', () => {
  it('shows the written lead and the picked free alternative with the person name restored', async () => {
    const brief: ApprovalBrief = {
      lead: 'p1 asks 150 EUR for a course that costs 0 EUR and is already mandatory.',
      alternatives: [
        { courseId: 'C00073', why: 'Free and covers the same SQL basics for p1.' },
        { courseId: 'C99999', why: 'Not a candidate.' },
      ],
    }
    await renderWithProviders(<LiveBrief subject={SUBJECT} records={RECORDS} insight={resource('ready', brief)} note={NOTE} />)
    expect(screen.getByText('Vasco Henriques asks 150 EUR for a course that costs 0 EUR and is already mandatory.')).toBeInTheDocument()
    expect(screen.getByText('SQL for Data Analysis · C00073 · LinkedIn · free')).toBeInTheDocument()
    expect(screen.getByText('Free and covers the same SQL basics for Vasco Henriques.')).toBeInTheDocument()
    expect(screen.queryByText('Not a candidate.')).not.toBeInTheDocument()
    expect(screen.getByText(NOTE)).toBeInTheDocument()
  })

  it('names a course that is both PIFOR and mandatory', async () => {
    const records: BriefRecords = { ...RECORDS, obligation: { kind: 'PIFOR + Mandatory', dueDate: '2021-08-12', completedOn: '2021-08-03' } }
    await renderWithProviders(<LiveBrief subject={SUBJECT} records={records} insight={resource('error')} note={NOTE} />)
    expect(screen.getByText('PIFOR + Mandatory, due 12/08/2021')).toBeInTheDocument()
    expect(screen.getByText('03/08/2021')).toBeInTheDocument()
  })

  it('links the person when their page is known', async () => {
    await renderWithProviders(<LiveBrief subject={SUBJECT} records={RECORDS} insight={resource('error')} note={NOTE} personPath="/training/people/vasco.henriques" />)
    const link = screen.getByRole('link', { name: 'Vasco Henriques' })
    expect(link).toHaveAttribute('href', '/training/people/vasco.henriques')
    expect(link.parentElement).toHaveTextContent('Other requests from Vasco Henriques')
  })

  it('keeps the records and says the AI is unavailable when the brief fails', async () => {
    await renderWithProviders(<LiveBrief subject={SUBJECT} records={RECORDS} insight={resource('error')} note={NOTE} />)
    expect(screen.getByText('Requested cost')).toBeInTheDocument()
    expect(screen.getByText('Mandatory, due 01/02/2027')).toBeInTheDocument()
    expect(screen.getByText('Not completed')).toBeInTheDocument()
    expect(screen.getByText('AI is unavailable, so only the records are shown.')).toBeInTheDocument()
    expect(screen.queryByText(NOTE)).not.toBeInTheDocument()
    expect(screen.queryByText('Free alternatives in the catalogue')).not.toBeInTheDocument()
  })

  it('shows a loading line while the brief is written', async () => {
    await renderWithProviders(<LiveBrief subject={SUBJECT} records={RECORDS} insight={resource('skeleton')} note={NOTE} />)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
    expect(screen.getByText('Catalogue price')).toBeInTheDocument()
  })
})
