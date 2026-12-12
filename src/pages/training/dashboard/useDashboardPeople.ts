import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { StateKey } from '../../../components/StateBadge/StateBadge'
import { prefersReducedMotion } from '../../../hooks/motion'
import type { Resource } from '../../../hooks/useResource'
import { useScopePeople } from '../../../hooks/useUnitPeople'
import type { BusinessUnitRow, DashboardScope } from '../../../services/types/training-ops'
import type { UnitPerson } from '../../../services/types/people'
import { STATE_FILTER, usePeopleTable } from '../people/usePeopleTable'
import type { PeopleTable } from '../people/usePeopleTable'

export interface DashboardPeople {
  available: boolean
  open: boolean
  people: Resource<UnitPerson[]>
  model: PeopleTable
  anchorRef: RefObject<HTMLDivElement | null>
  show: (state: StateKey) => void
  close: () => void
}

export function useDashboardPeople(scope: DashboardScope, businessUnits: readonly BusinessUnitRow[]): DashboardPeople {
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(0)
  const anchorRef = useRef<HTMLDivElement>(null)
  const available = scope.personId === undefined
  const listed = open && available
  const people = useScopePeople(listed ? { businessUnit: scope.businessUnit, category: scope.category } : null)
  const unitIds = new Map(businessUnits.map((unit) => [unit.name, unit.id]))
  const model = usePeopleTable(people.data ?? [], { unitIdOf: (row) => unitIds.get(row.businessUnit) ?? row.businessUnit, withUnit: true })

  useEffect(() => {
    if (focus > 0) anchorRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [focus])

  return {
    available,
    open: listed,
    people,
    model,
    anchorRef,
    show: (state) => {
      model.table.setFilter(STATE_FILTER, state)
      setOpen(true)
      setFocus((value) => value + 1)
    },
    close: () => setOpen(false),
  }
}
