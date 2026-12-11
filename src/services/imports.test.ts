import { describe, expect, it } from 'vitest'
import { getImports, importFileStatus } from './imports'

describe('getImports', () => {
  it('keeps the 15 files and the 33 unmatched rows of the IFCAM extract', async () => {
    const { files, initial } = await getImports()
    expect(files).toHaveLength(15)
    expect(files.reduce((sum, file) => sum + file.unmatched, 0)).toBe(33)
    expect(files.find((file) => file.id === initial.fileId)).toMatchObject({
      title: 'IFCAM activity extract',
      rowsRead: 3870,
      accepted: 3837,
      secondImport: { added: 0, skipped: 3870 },
    })
  })

  it('holds 19 diagnostics, with a null row when the board says missing', async () => {
    const { diagnostics } = await getImports()
    expect(diagnostics).toHaveLength(19)
    expect(diagnostics[0]).toMatchObject({ type: 'Unresolved person', row: 1127 })
    expect(diagnostics[17].row).toBeNull()
  })
})

describe('importFileStatus', () => {
  it('flags files that have unmatched rows', async () => {
    const { files } = await getImports()
    expect(importFileStatus(files[2])).toBe('Has unmatched rows')
    expect(importFileStatus(files[0])).toBe('All rows accepted')
  })
})
