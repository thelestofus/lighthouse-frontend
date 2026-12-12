import type { ReactNode, Ref } from 'react'
import { AsyncContent } from '../../../components/Async/AsyncContent'
import { ErrorState } from '../../../components/Async/ErrorState'
import { DataTable } from '../../../components/DataTable'
import type { TableMinWidth } from '../../../components/DataTable'
import { EmptyState } from '../../../components/EmptyState/EmptyState'
import { Section } from '../../../components/Layout/Section'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import type { Resource } from '../../../hooks/useResource'
import { useI18n } from '../../../i18n/useI18n'
import type { UnitPerson } from '../../../services/types/people'
import type { PeopleTable } from './usePeopleTable'

export interface PeopleSectionProps {
  people: Resource<UnitPerson[]>
  model: PeopleTable
  caption: string
  note: string
  emptyText: string
  minWidth: TableMinWidth
  actions?: ReactNode
  anchorRef?: Ref<HTMLDivElement>
}

export function PeopleSection({ people, model, caption, note, emptyText, minWidth, actions, anchorRef }: PeopleSectionProps) {
  const { t } = useI18n()
  return (
    <div ref={anchorRef}>
      <Section title={t('People')} note={note} actions={actions}>
        <AsyncContent
          resource={people}
          skeleton={
            <Skeleton>
              <TableSkeleton />
            </Skeleton>
          }
          error={(retry) => <ErrorState onRetry={retry} />}
          isEmpty={(rows) => rows.length === 0}
          empty={<EmptyState title={t('People')} text={emptyText} />}
        >
          {() => <DataTable table={model.table} columns={model.columns} filters={model.filters} minWidth={minWidth} caption={caption} searchPlaceholder={t('Search people')} />}
        </AsyncContent>
      </Section>
    </div>
  )
}
