import { describe, expect, it } from 'vitest'
import { getAcceptance, summarizeCases } from './acceptance'

describe('getAcceptance', () => {
  it('summarises 17 cases as 14 passed, 1 failed and 2 not executed', async () => {
    const { cases } = await getAcceptance()
    expect(summarizeCases(cases)).toEqual({ total: 17, passed: 14, failed: 1, notExecuted: 2 })
  })

  it('expands All roles to the four roles and keeps listed roles in order', async () => {
    const { cases } = await getAcceptance()
    expect(cases.find((c) => c.id === 'AT12')?.roles).toEqual(['Employee', 'Manager', 'Training', 'Finance'])
    expect(cases.find((c) => c.id === 'AT01')?.roles).toEqual(['Training', 'Manager', 'Employee'])
  })
})
