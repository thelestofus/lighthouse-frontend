import { useI18n } from '../../i18n/useI18n'
import type { DecisionRequest } from '../../services/types/ask'
import { StaticTable } from '../DataTable/StaticTable'
import { DecisionActions } from './DecisionActions'

export function RequestDecisions({ requests }: { requests: readonly DecisionRequest[] }) {
  const { t, fmt } = useI18n()
  const columns = [{ label: t('Person') }, { label: t('Course') }, { label: t('Cost'), align: 'right' as const }, { label: '' }]
  const rows = requests.map((request) => [request.personName, request.courseTitle, fmt.money(request.costEur, 'EUR'), <DecisionActions key={request.requestId} request={request} />])
  return <StaticTable variant="plain" columns={columns} rows={rows} minWidth={640} />
}
