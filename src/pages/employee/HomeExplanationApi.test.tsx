import fs from 'node:fs'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import Home from './Home'

const home: unknown = JSON.parse(fs.readFileSync('mock/samples/employee/home.json', 'utf8'))
const INSIGHT = '/api/learning/insights/explanation'
const PARAGRAPHS = ['You joined on 01/10/2024, so three trainings were due on 31/10/2024.', 'Start with the three short ones: 1 h 40 min in total.']

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'application/problem+json' } })
}

let insightStatus: number
let insightBodies: { language: string; facts: { question: string; facts: { label: string; value: string }[] } }[]

beforeEach(() => {
  insightStatus = 200
  insightBodies = []
  vi.stubEnv('VITE_DATA_SOURCE', 'api')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (path: string, init?: RequestInit) => {
      if (path === INSIGHT) {
        insightBodies.push(JSON.parse(String(init?.body)))
        return insightStatus === 200 ? json({ paragraphs: PARAGRAPHS }) : json({ title: 'Unavailable', status: insightStatus }, insightStatus)
      }
      if (path === '/api/compliance/me/home') return json(home)
      return json({ title: 'Not found', status: 404 }, 404)
    }),
  )
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

async function openWhy() {
  const user = userEvent.setup()
  await renderWithProviders(<Home />, { role: 'Employee', route: '/employee' })
  await screen.findByRole('heading', { level: 1 })
  expect(insightBodies).toHaveLength(0)
  await user.click(screen.getByRole('button', { name: 'Why is one deadline from 2024?' }))
  return screen.findByRole('complementary', { name: 'Details' })
}

describe('Home deadline explanation in api mode', () => {
  it('asks only when the panel opens and shows the written paragraphs', async () => {
    const panel = await openWhy()
    expect(await within(panel).findByText(PARAGRAPHS[0])).toBeInTheDocument()
    expect(within(panel).getByText(PARAGRAPHS[1])).toBeInTheDocument()
    expect(insightBodies).toHaveLength(1)
    expect(insightBodies[0].facts.question).toBe('Why is one deadline from 2024?')
    expect(insightBodies[0].facts.facts).toContainEqual({ label: 'Entry date', value: '01/10/2024' })
  })

  it('keeps the standard explanation when the AI is unavailable', async () => {
    insightStatus = 503
    const panel = await openWhy()
    await waitFor(() => expect(within(panel).getByText(/These courses were due 30 days later/)).toBeInTheDocument())
    expect(within(panel).queryByText(PARAGRAPHS[0])).not.toBeInTheDocument()
  })
})
