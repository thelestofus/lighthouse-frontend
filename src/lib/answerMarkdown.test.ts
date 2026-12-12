import { describe, expect, it } from 'vitest'
import { answerBlocks, inlineParts } from './answerMarkdown'

describe('answerBlocks', () => {
  it('turns a markdown table, a list and plain lines into blocks', () => {
    expect(
      answerBlocks([
        'You have two courses:',
        '| Course | Deadline |',
        '|---|---|',
        '| Ethics | 2024-10-31 |',
        '| SQL | 2027-02-01 |',
        '- first',
        '- second',
        '## Next',
      ]),
    ).toEqual([
      { kind: 'paragraph', text: 'You have two courses:' },
      { kind: 'table', head: ['Course', 'Deadline'], rows: [['Ethics', '2024-10-31'], ['SQL', '2027-02-01']] },
      { kind: 'list', ordered: false, items: ['first', 'second'] },
      { kind: 'heading', text: 'Next' },
    ])
  })

  it('keeps pipe lines without a separator row as paragraphs', () => {
    expect(answerBlocks(['| not a table |'])).toEqual([{ kind: 'paragraph', text: '| not a table |' }])
  })
})

describe('inlineParts', () => {
  it('marks bold text, dates and known terms', () => {
    expect(inlineParts('**Ethics** was due 2024-10-31 and is NON_COMPLIANT, not SQL', (token) => token === 'NON_COMPLIANT')).toEqual([
      { kind: 'strong', value: 'Ethics' },
      { kind: 'text', value: ' was due ' },
      { kind: 'date', value: '2024-10-31' },
      { kind: 'text', value: ' and is ' },
      { kind: 'term', value: 'NON_COMPLIANT' },
      { kind: 'text', value: ', not ' },
      { kind: 'text', value: 'SQL' },
    ])
  })
})
