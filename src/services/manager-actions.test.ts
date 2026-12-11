import { describe, expect, it } from 'vitest'
import { getManagerActions } from './manager-actions'

describe('getManagerActions', () => {
  it('keeps the course options of the recommend and assign modals in board order', async () => {
    const actions = await getManagerActions()
    expect(actions.referenceDate).toBe('2026-12-10')
    expect(actions.recommendable.map((course) => course.id)).toEqual(['C00125', 'C00045', 'C00073', 'C00119', 'C00294'])
    expect(actions.assignable[0]).toEqual({ id: 'C00017', title: 'Determine the risks and limitations of AI', provider: 'IFCAM', durationHours: 0.25 })
    expect(actions.recommendable[0].durationHours).toBeNull()
  })
})
