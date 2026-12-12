import { describe, expect, it } from 'vitest'
import type { StateKey } from '../components/StateBadge/StateBadge'
import { CONFORMING, UNDETERMINED, matchesStateFilter } from './unitPeople'

const STATES: readonly StateKey[] = ['Non-Compliant', 'At Risk', 'Compliant', 'Unresolved', 'Not Applicable']

function matching(wanted: string): StateKey[] {
  return STATES.filter((state) => matchesStateFilter(state, wanted))
}

describe('people state filter', () => {
  it('counts At Risk people among the employees compliant', () => {
    expect(matching(CONFORMING)).toEqual(['At Risk', 'Compliant'])
  })

  it('keeps only the states without a determinable compliance in not determinable', () => {
    expect(matching(UNDETERMINED)).toEqual(['Unresolved', 'Not Applicable'])
  })

  it('matches one state exactly', () => {
    expect(matching('Non-Compliant')).toEqual(['Non-Compliant'])
  })
})
