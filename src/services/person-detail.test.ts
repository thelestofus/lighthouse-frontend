import { describe, expect, it } from 'vitest'
import { getPersonDetail } from './person-detail'

describe('getPersonDetail', () => {
  it('returns the representative direct report with its nine obligations', async () => {
    const view = await getPersonDetail('adriana.esteves.00279')
    expect(view.kind).toBe('direct-report')
    if (view.kind !== 'direct-report') return
    expect(view.person.name).toBe('Adriana Esteves')
    expect(view.detail?.obligations).toHaveLength(9)
    expect(view.detail?.recoveryPlan.map((step) => step.rank)).toEqual([1, 2, 3, null])
    expect(view.detail?.headline.shortestThreeHours).toBe(1.6667)
    expect(view.detail?.certifications[0].document.reference).toBe('CERT055')
  })

  it('returns the own record of every other direct report', async () => {
    const vasco = await getPersonDetail('vasco.henriques.00443')
    expect(vasco).toMatchObject({ kind: 'direct-report', person: { name: 'Vasco Henriques', overdueCount: 7 } })
    if (vasco.kind !== 'direct-report') return
    expect(vasco.detail?.personId).toBe('vasco.henriques.00443')
    expect(vasco.detail?.headline.overdue).toBe(7)
    expect(vasco.detail?.request).toMatchObject({ id: 'R088', status: 'Waiting for Manager' })
    const duarte = await getPersonDetail('duarte.azevedo.01201')
    expect(duarte).toMatchObject({ kind: 'direct-report', detail: { headline: { overdue: 1 }, certifications: [], request: null } })
  })

  it('tells anyone else apart as outside the team', async () => {
    expect(await getPersonDetail('outside')).toEqual({
      kind: 'outside-team',
      personId: 'outside',
      manager: 'Adriana Ramos',
      directReports: 56,
    })
    expect(await getPersonDetail('diogo.iglesias.00461')).toEqual({ kind: 'outside-team', personId: 'diogo.iglesias.00461', manager: 'Adriana Ramos', directReports: 56 })
  })
})
