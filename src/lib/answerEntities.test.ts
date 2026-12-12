import { describe, expect, it } from 'vitest'
import { EMPTY_DIRECTORY, entityDirectory } from './answerEntities'

const directory = entityDirectory([
  { name: 'Gonçalo Gomes', to: '/manager/team/1' },
  { name: 'Ana Rita', to: '/manager/team/2' },
  { name: 'Ana Rita Sousa', to: '/manager/team/3' },
  { name: 'Rui Lopes', to: '/manager/team/4' },
  { name: 'Rui Lopes', to: '/manager/team/5' },
  { name: 'Al', to: '/manager/team/6' },
])

describe('entityDirectory', () => {
  it('finds a whole cell ignoring accents, case and spaces', () => {
    expect(directory.find(' goncalo GOMES ')).toEqual({ name: 'Gonçalo Gomes', to: '/manager/team/1' })
    expect(directory.find('Gonçalo')).toBeNull()
  })

  it('links names inside text and keeps the original spelling', () => {
    expect(directory.split('Goncalo Gomes e Ana Rita Sousa têm 10.')).toEqual([
      { kind: 'entity', value: 'Goncalo Gomes', entity: { name: 'Gonçalo Gomes', to: '/manager/team/1' } },
      { kind: 'text', value: ' e ' },
      { kind: 'entity', value: 'Ana Rita Sousa', entity: { name: 'Ana Rita Sousa', to: '/manager/team/3' } },
      { kind: 'text', value: ' têm 10.' },
    ])
  })

  it('ignores names inside longer words', () => {
    expect(directory.split('Ana Ritas')).toEqual([{ kind: 'text', value: 'Ana Ritas' }])
  })

  it('never links a name shared by two people or too short to be safe', () => {
    expect(directory.find('Rui Lopes')).toBeNull()
    expect(directory.find('Al')).toBeNull()
  })

  it('returns plain text when nothing is known', () => {
    expect(EMPTY_DIRECTORY.split('Gonçalo Gomes')).toEqual([{ kind: 'text', value: 'Gonçalo Gomes' }])
    expect(entityDirectory([]).find('x')).toBeNull()
  })
})
