import { useRef, useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useFocusTrap } from './useFocusTrap'

function Trap() {
  const ref = useRef<HTMLDivElement>(null)
  const [step, setStep] = useState<'ask' | 'done'>('ask')
  useFocusTrap(ref, true)
  return (
    <>
      <button type="button">Outside</button>
      <div ref={ref} tabIndex={-1}>
        {step === 'ask' ? (
          <>
            <button type="button">Cancel</button>
            <button type="button" onClick={() => setStep('done')}>
              Confirm
            </button>
          </>
        ) : (
          <button type="button">Close</button>
        )}
      </div>
    </>
  )
}

describe('useFocusTrap', () => {
  it('wraps Tab inside the container', async () => {
    const user = userEvent.setup()
    render(<Trap />)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Confirm' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('keeps focus inside when the focused button is removed', async () => {
    const user = userEvent.setup()
    render(<Trap />)
    await user.tab()
    await user.keyboard('{Enter}')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Outside' })).not.toHaveFocus()
  })
})
