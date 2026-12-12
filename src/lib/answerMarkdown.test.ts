import { describe, expect, it } from 'vitest'
import { answerBlocks, cellEntityOf, certificationIdOf, entityIdOf, entityOrderOf, idColumnsOf, inlineParts, leadingNumber, plainCell, requestIdOf, tableView } from './answerMarkdown'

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

  it('turns chart markers into chart blocks, also when they sit inside a line or a list', () => {
    expect(answerBlocks(['Overdue by unit:', '[[chart:c1]]', 'See the trend [[chart:c2]] below.', '- Sales', '[[chart:c3]]', '- IT', '[[chart:bad id]]'])).toEqual([
      { kind: 'paragraph', text: 'Overdue by unit:' },
      { kind: 'chart', id: 'c1' },
      { kind: 'paragraph', text: 'See the trend below.' },
      { kind: 'chart', id: 'c2' },
      { kind: 'list', ordered: false, items: ['Sales'] },
      { kind: 'chart', id: 'c3' },
      { kind: 'list', ordered: false, items: ['IT'] },
      { kind: 'paragraph', text: '[[chart:bad id]]' },
    ])
  })

  it('leaves chart markers inside table rows untouched', () => {
    expect(answerBlocks(['| A | B |', '|---|---|', '| x | [[chart:c1]] |'])).toEqual([{ kind: 'table', head: ['A', 'B'], rows: [['x', '[[chart:c1]]']] }])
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

describe('requestIdOf', () => {
  it('finds old and new request ids', () => {
    expect(requestIdOf(['R055', 'Media update'])).toBe('R055')
    expect(requestIdOf(['Advanced Risk', 'REQ-CUS3O3X6'])).toBe('REQ-CUS3O3X6')
    expect(requestIdOf(['REQUEST', 'NON_COMPLIANT'])).toBeNull()
  })
})

describe('certificationIdOf', () => {
  it('finds imported and generated certification ids', () => {
    expect(certificationIdOf(['CERT005', 'Synthetic Professional Certificate'])).toBe('CERT005')
    expect(certificationIdOf(['kdmwqldqw', 'CRT-PSPHVYG4'])).toBe('CRT-PSPHVYG4')
    expect(certificationIdOf(['CERTIFICATE', 'R055', 'C00175'])).toBeNull()
  })

  it('marks certification ids in text', () => {
    expect(inlineParts('CERT005 and CRT-LZRFPML6 are AT_RISK', (token) => token === 'AT_RISK')).toEqual([
      { kind: 'certification', value: 'CERT005' },
      { kind: 'text', value: ' and ' },
      { kind: 'certification', value: 'CRT-LZRFPML6' },
      { kind: 'text', value: ' are ' },
      { kind: 'term', value: 'AT_RISK' },
    ])
  })
})

describe('id columns', () => {
  it('recognises the columns that hold request, course and certification ids in any supported language', () => {
    expect(idColumnsOf(['Request', 'Course ID', '**Certificação**', 'Title', 'Curso'])).toEqual(['request', 'course', 'certification', null, 'course'])
  })

  it('takes only id-shaped values with a digit from an id column, and a known id shape wins over the column', () => {
    expect(cellEntityOf('DEMO-PAID-01', 'course')).toEqual({ kind: 'course', id: 'DEMO-PAID-01' })
    expect(cellEntityOf('`C00175`', 'course')).toEqual({ kind: 'course', id: 'C00175' })
    expect(cellEntityOf('CERT055', 'course')).toEqual({ kind: 'certification', id: 'CERT055' })
    expect(cellEntityOf('REQ-CUS3O3X6', null)).toEqual({ kind: 'request', id: 'REQ-CUS3O3X6' })
    expect(cellEntityOf('Advanced Risk Management', 'course')).toBeNull()
    expect(cellEntityOf('PowerBI', 'course')).toBeNull()
    expect(cellEntityOf('DEMO-PAID-01', null)).toBeNull()
  })

  it('finds an id from its column first and from the text of the row otherwise', () => {
    const columns = idColumnsOf(['Course', 'Title'])
    expect(entityIdOf(['DEMO-PAID-01', 'Advanced'], columns, 'course')).toBe('DEMO-PAID-01')
    expect(entityIdOf(["C00012 L'Ethique", '15 min'], columns, 'course')).toBe('C00012')
    expect(entityIdOf(['Title only', 'R010'], columns, 'request')).toBe('R010')
    expect(entityIdOf(['CERT055', 'CERT055'], columns, 'course')).toBeNull()
    expect(entityIdOf(['CERT055', 'CERT055'], columns, 'certification')).toBe('CERT055')
  })

  it('orders the entities by the columns of the table, then requests, certifications and courses', () => {
    expect(entityOrderOf(idColumnsOf(['Certification', 'Request']))).toEqual(['certification', 'request', 'course'])
    expect(entityOrderOf(idColumnsOf(['Name', 'Cost']))).toEqual(['request', 'certification', 'course'])
  })
})

