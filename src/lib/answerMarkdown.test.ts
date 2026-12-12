import { describe, expect, it } from 'vitest'
import { answerBlocks, inlineParts, leadingNumber, plainCell, tableView } from './answerMarkdown'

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

describe('tableView', () => {
  it('shows a single row of numbers as stat tiles', () => {
    expect(tableView(['Waiting for the manager', 'Waiting for Training', 'Approved'], [['**20**', '20', '40']])).toBe('stats')
    expect(tableView(['Paid', 'Total'], [['8', '1 200 EUR']])).toBe('stats')
  })

  it('shows a label and a number per row as bars', () => {
    expect(tableView(['Business unit', 'Requests'], [['CACEIS', '29 requests'], ['LCL', '16']])).toBe('bars')
  })

  it('keeps request rows and mixed rows as a table', () => {
    expect(tableView(['Request', 'Cost'], [['R010', '150 EUR'], ['R020', '0 EUR']])).toBe('rows')
    expect(tableView(['Person', 'Course'], [['Joao', 'Ethics']])).toBe('rows')
    expect(tableView(['A', 'B', 'C', 'D', 'E'], [['1', '2', '3', '4', '5']])).toBe('rows')
  })
})

describe('leadingNumber and plainCell', () => {
  it('reads the number at the start of a cell', () => {
    expect(leadingNumber('**29** requests')).toBe(29)
    expect(leadingNumber('1 200 EUR')).toBe(1200)
    expect(leadingNumber('12,5%')).toBe(12.5)
    expect(leadingNumber('none')).toBeNull()
  })

  it('drops bold and code marks', () => {
    expect(plainCell(' **R010** `x` ')).toBe('R010 x')
  })
})

describe('answerBlocks with consecutive tables', () => {
  it('starts a new table at each header row followed by a separator', () => {
    expect(answerBlocks(['| A | B |', '|---|---|', '| 1 | 2 |', '', '| C | D |', '|---|---|', '| x | 3 |', '| y | 4 |'])).toEqual([
      { kind: 'table', head: ['A', 'B'], rows: [['1', '2']] },
      { kind: 'table', head: ['C', 'D'], rows: [['x', '3'], ['y', '4']] },
    ])
  })
})
