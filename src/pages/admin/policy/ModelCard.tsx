import { ErrorState } from '../../../components/Async/ErrorState'
import { StaticTable } from '../../../components/DataTable'
import { Select } from '../../../components/Form/Select'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { useResource } from '../../../hooks/useResource'
import { useI18n } from '../../../i18n/useI18n'
import { modelRoutes } from '../../../services/administration'
import type { ModelRoute, PolicyEditor, RouteTier } from '../../../services/administration'
import { Card } from '../AdminParts'
import adminStyles from '../Admin.module.css'
import styles from './Policy.module.css'

const MODELS: Record<string, string> = {
  default: 'Deployment default · the model configured on the server',
  deterministic: 'Deterministic · fixed answers, sends no data to a model',
  auto: 'Auto · picks no model, a fast, a standard or a deep model for each question',
}

const TIERS: Record<RouteTier, readonly [string, string]> = {
  light: ['Fast', 'One fact or one count, with no breakdown.'],
  standard: ['Standard', 'Analysis with one or two breakdowns, lists and rankings.'],
  deep: ['Deep', 'An action, a comparison, a cause or a trend, three or more breakdowns, or a long conversation.'],
}

function RoutesTable({ routes }: { routes: readonly ModelRoute[] }) {
  const { t } = useI18n()
  const code = (text: string) => <code className={styles.code}>{text}</code>
  return (
    <StaticTable
      minWidth={640}
      columns={[{ label: t('Route'), width: 16 }, { label: t('Model'), width: 22 }, { label: t('Reasoning'), width: 14 }, { label: t('When it is used'), width: 48 }]}
      rows={[
        [<span key="name" className={adminStyles.strong}>{t('Deterministic')}</span>, t('no model'), '—', t('The intent detector recognises the question. The local engine answers, with no tokens.')],
        ...routes.map((route) => [<span key="name" className={adminStyles.strong}>{t(TIERS[route.tier][0])}</span>, code(route.model), code(route.effort), t(TIERS[route.tier][1])]),
      ]}
    />
  )
}

function AutoRoutes() {
  const { t } = useI18n()
  const routes = useResource(modelRoutes, 'model-routes')
  return (
    <div className={styles.routes}>
      {routes.data && <RoutesTable routes={routes.data} />}
      {routes.phase === 'error' && <ErrorState onRetry={routes.reload} />}
      {!routes.data && routes.phase !== 'error' && <Skeleton><TableSkeleton /></Skeleton>}
      <p className={adminStyles.note}>{t('The models and effort of each route come from LIGHTHOUSE_AI_ROUTES. The chosen route is recorded with each answer and in AI usage.')}</p>
    </div>
  )
}

export function ModelCard({ editor, model, onPick }: { editor: PolicyEditor; model: string; onPick: (model: string) => void }) {
  const { t } = useI18n()
  return (
    <Card title={t('Model')} note={t('Auto picks the model and the reasoning effort for each question. The available models come from the server configuration.')}>
      <Select label={t('Model')} value={model} onChange={onPick} full
        options={editor.models.map((name) => ({ value: name, label: MODELS[name] ? t(MODELS[name]) : name }))} />
      {model === 'auto' && <AutoRoutes />}
    </Card>
  )
}
