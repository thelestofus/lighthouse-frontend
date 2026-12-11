import { describe, expect, it } from 'vitest'
import { getPersonDetail, nameFromPersonId } from './person-detail'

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

  it('builds another direct report from the team row only', async () => {
    const view = await getPersonDetail('vasco.henriques.00443')
    expect(view).toMatchObject({ kind: 'direct-report', detail: null, person: { name: 'Vasco Henriques', overdueCount: 7 } })
  })

  it('tells anyone else apart as outside the team', async () => {
    expect(await getPersonDetail('outside')).toEqual({
      kind: 'outside-team',
      personId: 'outside',
      personName: 'Diogo Iglesias',
      manager: 'Adriana Ramos',
      directReports: 56,
    })
    expect(await getPersonDetail('diogo.iglesias.00461')).toMatchObject({ kind: 'outside-team', personName: 'Diogo Iglesias' })
  })

  it('derives a display name from a person id', () => {
    expect(nameFromPersonId('hugo.neves.luar.00730')).toBe('Hugo Neves Luar')
  })
})
