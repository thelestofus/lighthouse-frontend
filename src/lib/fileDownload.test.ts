import { afterEach, describe, expect, it, vi } from 'vitest'
import { fileNameFrom, saveBlob } from './fileDownload'

afterEach(() => vi.restoreAllMocks())

describe('fileNameFrom', () => {
  it('takes the quoted file name of Content-Disposition', () => {
    expect(fileNameFrom('attachment; filename="acceptance-report-2026-12-12.csv"', 'x.csv')).toBe('acceptance-report-2026-12-12.csv')
  })

  it('falls back when the header is missing or has no name', () => {
    expect(fileNameFrom(null, 'x.csv')).toBe('x.csv')
    expect(fileNameFrom('attachment', 'x.csv')).toBe('x.csv')
  })
})

describe('saveBlob', () => {
  it('clicks a download link with the object URL and the name, then revokes it', () => {
    const create = vi.fn(() => 'blob:file')
    const revoke = vi.fn()
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }))
    const names: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(`${this.download}|${this.href}`)
    })
    const blob = new Blob(['a'])
    saveBlob(blob, 'file.csv')
    expect(create).toHaveBeenCalledWith(blob)
    expect(names).toEqual(['file.csv|blob:file'])
    expect(revoke).toHaveBeenCalledWith('blob:file')
    vi.unstubAllGlobals()
  })
})
