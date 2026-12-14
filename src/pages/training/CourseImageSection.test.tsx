import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { CourseImageSection } from './CourseImageSection'
import { useCourseCover } from './useCourseCover'

function Harness() {
  const cover = useCourseCover(null, undefined, null, 'C00099')
  return <CourseImageSection cover={cover} />
}

describe('CourseImageSection', () => {
  beforeEach(() => {
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:cover'), revokeObjectURL: vi.fn() }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('previews a chosen image and lets it be removed', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<Harness />)
    await user.upload(screen.getByLabelText(/Drop an image here/), new File(['png'], 'cover.png', { type: 'image/png' }))
    expect(screen.getByRole('img', { name: 'Cover image of the course' })).toHaveAttribute('src', 'blob:cover')
    expect(screen.getByText('cover.png')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.queryByRole('img', { name: 'Cover image of the course' })).not.toBeInTheDocument()
  })

  it('refuses a file that is not an image', async () => {
    const user = userEvent.setup({ applyAccept: false })
    await renderWithProviders(<Harness />)
    await user.upload(screen.getByLabelText(/Drop an image here/), new File(['pdf'], 'brief.pdf', { type: 'application/pdf' }))
    expect(screen.getByText('Choose a PNG, JPG or WebP image up to 5 MB.')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('offers no AI generation without the API', async () => {
    await renderWithProviders(<Harness />)
    expect(screen.queryByRole('button', { name: 'Generate with Rocky' })).toBeNull()
  })
})
