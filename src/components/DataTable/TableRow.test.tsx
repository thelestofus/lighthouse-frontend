import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { TableRow } from './TableRow'
import type { RowTarget } from './TableRow'

function renderRow(target: RowTarget, onAction = vi.fn()) {
  render(
    <MemoryRouter initialEntries={['/list']}>
      <Routes>
        <Route
          path="/list"
          element={
            <table>
              <tbody>
                <TableRow target={target}>
                  <td>Row text</td>
                  <td>
                    <button type="button" onClick={onAction}>
                      Act
                    </button>
                  </td>
                </TableRow>
              </tbody>
            </table>
          }
        />
        <Route path="/detail" element={<h1>Detail page</h1>} />
      </Routes>
    </MemoryRouter>,
  )
  return onAction
}

describe('TableRow', () => {
  it('opens the link when the row is clicked', async () => {
    renderRow({ href: '/detail' })
    await userEvent.click(screen.getByText('Row text'))
    expect(screen.getByRole('heading', { name: 'Detail page' })).toBeInTheDocument()
  })

  it('keeps inner buttons working without opening the row', async () => {
    const onAction = renderRow({ href: '/detail' })
    await userEvent.click(screen.getByRole('button', { name: 'Act' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('heading', { name: 'Detail page' })).not.toBeInTheDocument()
  })

  it('runs the open action of rows without a link', async () => {
    const onOpen = vi.fn()
    renderRow({ onOpen })
    await userEvent.click(screen.getByText('Row text'))
    expect(onOpen).toHaveBeenCalledTimes(1)
  })
})
