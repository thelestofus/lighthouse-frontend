import { describe, expect, it } from 'vitest'
import { nextQuestions } from './nextQuestions'

const defaults = ['Which of my trainings are overdue?', 'What is due soon?']

describe('nextQuestions', () => {
  it('starts with the role defaults', () => {
    expect(nextQuestions([], defaults)).toEqual(defaults)
  })

  it('offers the follow-ups of the latest answer that has them', () => {
    const turns = [
      { question: 'Java courses?', followUps: ['Which are free?', 'Which take under 2 hours?'] },
      { question: 'Enrol me in C00221', followUps: [] },
    ]
    expect(nextQuestions(turns, defaults)).toEqual(['Which are free?', 'Which take under 2 hours?'])
  })

  it('drops questions already asked, ignoring case and spaces', () => {
    const turns = [
      { question: 'what is due soon? ' },
      { question: 'Java courses?', followUps: ['Java courses?', 'Which are free?'] },
    ]
    expect(nextQuestions(turns, defaults)).toEqual(['Which are free?'])
    expect(nextQuestions([{ question: 'What is due soon?' }], defaults)).toEqual(['Which of my trainings are overdue?'])
  })
})
