import { useMemo } from 'react'
import { paths } from '../../app/paths'
import { ButtonLink } from '../../components/Button/Button'
import { CellLink, CellMuted, DataTable, useTableState } from '../../components/DataTable'
import type { Column, FilterControl, TableFilter, TableState } from '../../components/DataTable'
import { Icon } from '../../components/Icon/Icon'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useI18n } from '../../i18n/useI18n'
import { foldedLowerCase } from '../../lib/text'
import { textSortValue } from '../../lib/sort'
import type { CatalogueAdmin, CatalogueAdminCourse } from '../../services/types/training-admin'

const DURATION_KNOWN = 'Known'
export const DURATION_MISSING = 'Missing'

const FILTERS: readonly TableFilter<CatalogueAdminCourse>[] = [
  { id: 'provider', value: (course) => course.provider },
  { id: 'category', value: (course) => course.category },
  { id: 'duration', value: (course) => (course.durationHours === null ? DURATION_MISSING : DURATION_KNOWN) },
  { id: 'active', value: (course) => (course.active ? 'Active' : 'Inactive') },
]

function strings(values: readonly string[]) {
  return values.map((value) => ({ value, label: value }))
}

function useCatalogueColumns(): Column<CatalogueAdminCourse>[] {
  const { t, fmt } = useI18n()
  return useMemo(
    () => [
      { id: 'id', label: t('ID'), numeric: true, sortValue: (course) => textSortValue(course.id), render: (course) => <CellMuted>{course.id}</CellMuted> },
      {
        id: 'title',
        label: t('Title'),
        sortValue: (course) => foldedLowerCase(course.title),
        render: (course) => <CellLink to={paths.training.course(course.id)}>{course.title}</CellLink>,
      },
      { id: 'provider', label: t('Provider'), numeric: true, sortValue: (course) => textSortValue(course.provider), render: (course) => course.provider },
      { id: 'category', label: t('Category'), numeric: true, sortValue: (course) => textSortValue(course.category), render: (course) => course.category },
      {
        id: 'duration',
        label: t('Duration'),
        sortValue: (course) => course.durationHours,
        render: (course) => (course.durationHours === null ? <CellMuted>{t('missing')}</CellMuted> : fmt.duration(course.durationHours)),
      },
      {
        id: 'cost',
        label: t('Cost'),
        align: 'right',
        numeric: true,
        sortValue: (course) => course.costEur,
        render: (course) => t('{0} EUR', fmt.integer(course.costEur)),
      },
      {
        id: 'state',
        label: t('State'),
        sortValue: (course) => (course.active ? 'active' : 'inactive'),
        render: (course) => <StateBadge state={course.active ? 'Active' : 'Inactive'} />,
      },
      {
        id: 'edit',
        label: '',
        align: 'right',
        sortable: false,
        render: (course) => (
          <ButtonLink to={paths.training.editCourse(course.id)} kind="ghost" size="sm" ariaLabel={t('Edit {0}', course.title)}>
            <Icon name="edit" size={14} strokeWidth={1.6} />
            {t('Edit')}
          </ButtonLink>
        ),
      },
    ],
    [t, fmt],
  )
}

export function useCatalogueTable(catalogue: CatalogueAdmin): { table: TableState<CatalogueAdminCourse>; columns: Column<CatalogueAdminCourse>[] } {
  const columns = useCatalogueColumns()
  const table = useTableState(catalogue.courses, {
    columns,
    searchKeys: ['title', 'id', 'providerContentId'],
    filters: FILTERS,
    pageSize: catalogue.initial.pageSize,
    pageSizes: catalogue.initial.pageSizes,
    foldSearch: true,
  })
  return { table, columns }
}

function catalogueFilters(catalogue: CatalogueAdmin, t: (key: string) => string): FilterControl[] {
  return [
    { id: 'provider', label: t('Provider'), allLabel: t('All providers'), options: strings(catalogue.providers) },
    { id: 'category', label: t('Category'), allLabel: t('All categories'), options: strings(catalogue.categories) },
    {
      id: 'duration',
      label: t('Duration'),
      allLabel: t('Any duration'),
      options: [
        { value: DURATION_KNOWN, label: t('Duration known') },
        { value: DURATION_MISSING, label: t('Duration missing') },
      ],
    },
    {
      id: 'active',
      label: t('Active'),
      allLabel: t('Active and inactive'),
      options: [
        { value: 'Active', label: t('Active') },
        { value: 'Inactive', label: t('Inactive') },
      ],
    },
  ]
}

export function CatalogueTable({ catalogue, table, columns }: { catalogue: CatalogueAdmin; table: TableState<CatalogueAdminCourse>; columns: readonly Column<CatalogueAdminCourse>[] }) {
  const { t } = useI18n()
  return (
    <DataTable
      table={table}
      columns={columns}
      rowTarget={(course) => ({ href: paths.training.course(course.id) })}
      caption={t('Catalogue courses')}
      searchPlaceholder={t('Search by title or ID')}
      filters={catalogueFilters(catalogue, t)}
      wideSuggestions
    />
  )
}
