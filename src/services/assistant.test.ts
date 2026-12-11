import { describe, expect, it } from 'vitest'
import { getAssistant } from './assistant'

describe('getAssistant', () => {
  it('matches the Assistant boards', async () => {
    const data = await getAssistant()
    expect(data.initial).toEqual({ topic: 'why', planned: false, openPanel: null, openModal: null })
    expect(data.topics).toEqual(['why', 'na', 'deny', 'inj', 'down'])
    expect(data.answers.why.blocks).toHaveLength(4)
    expect(data.answers.down.question).toBe(data.answers.why.question)
    expect(data.plan).toEqual({ courseIds: ['C00012', 'C00010', 'C00013'], totalHours: 1.6667, dueDate: '2024-10-31' })
    expect(data.sinceLastVisit.items).toHaveLength(3)
    expect(data.evidence.map((item) => item.id)).toEqual(['date', 'hours', 'req'])
  })
})
