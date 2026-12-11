import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../test/render'
import { TextField } from './TextField'

describe('TextField', () => {
  it('associates the label with the input', async () => {
    const user = userEvent.setup()
    await renderWithProviders(<TextField label="Course title" />)
    await user.type(screen.getByLabelText('Course title'), 'SQL')
    expect(screen.getByLabelText('Course title')).toHaveValue('SQL')
  })

  it('announces the error and links the note to the input', async () => {
    await renderWithProviders(<TextField label="URL" note="Shown to employees" error="Enter a URL." />)
    const input = screen.getByLabelText('URL')
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a URL.')
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription('Shown to employees Enter a URL.')
  })
})
