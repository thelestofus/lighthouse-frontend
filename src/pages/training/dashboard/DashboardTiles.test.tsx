import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '../../../test/render'
import { DashboardTiles } from './DashboardTiles'

describe('DashboardTiles without indicators', () => {
  it('explains that activity is not calculated for a mix of filters', async () => {
    await renderWithProviders(<DashboardTiles kpis={[]} status={null} onOpen={() => undefined} />)
    expect(screen.getByText('Training activity is calculated for the whole company, one business unit, or internal or external people, not for a mix of them.')).toBeInTheDocument()
    expect(screen.queryByText('Select a number to see how it is calculated')).not.toBeInTheDocument()
  })
})
