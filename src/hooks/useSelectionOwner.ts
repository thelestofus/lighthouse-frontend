import { useEffect } from 'react'
import { announceSelection, setSelectionOwner } from '../services/scenario-selection'

export function useSelectionOwner(owner: string | null): void {
  setSelectionOwner(owner)
  useEffect(announceSelection, [owner])
}
