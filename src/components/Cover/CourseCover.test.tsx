import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CourseCover } from './CourseCover'

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(new Response(new Blob(['webp'], { type: 'image/webp' }), { status: 200, headers: { 'Content-Type': 'image/webp' } }))
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:saved'), revokeObjectURL: vi.fn() }))
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('CourseCover', () => {
  it('shows the saved cover of the course in api mode', async () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'api')
    const { container, unmount } = render(<CourseCover course={{ id: 'C00042', provider: 'IFCAM', cover: 'abc' }} />)
    await waitFor(() => expect(container.querySelector('img')).toHaveAttribute('src', 'blob:saved'))
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/learning/catalog/C00042/cover?v=abc')
    unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:saved')
  })

  it('keeps the provider cover when the course has none', () => {
    vi.stubEnv('VITE_DATA_SOURCE', 'api')
    const { container } = render(<CourseCover course={{ id: 'C00043', provider: 'IFCAM' }} />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
