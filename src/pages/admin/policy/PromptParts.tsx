import { ErrorState } from '../../../components/Async/ErrorState'
import { Skeleton } from '../../../components/Skeleton/Skeleton'
import { TableSkeleton } from '../../../components/Skeleton/Composed'
import { useResource } from '../../../hooks/useResource'
import { useI18n } from '../../../i18n/useI18n'
import { withSection } from '../../../lib/aiPolicy'
import { promptSections } from '../../../services/administration'
import type { PromptSection } from '../../../services/administration'
import { Card } from '../AdminParts'
import adminStyles from '../Admin.module.css'
import { PartEditor } from './PartEditor'

type Sections = Readonly<Record<string, string>> | undefined

function RoleParts({ catalog, sections, onChange }: { catalog: readonly PromptSection[]; sections: Sections; onChange: (sections: Record<string, string>) => void }) {
  const { t } = useI18n()
  const base = (key: string) => catalog.find((section) => section.key === key)?.defaultText ?? ''
  return (
    <PartEditor
      sections={catalog}
      stateOf={(key) => {
        const changed = sections?.[key] !== undefined
        return { text: sections?.[key] ?? base(key), changed, label: changed ? t('Changed for this role') : t('Base prompt') }
      }}
      onChange={(key, text) => onChange(withSection(sections, key, text, base(key)))}
      onReset={(key) => onChange(withSection(sections, key, base(key), base(key)))}
      resetLabel={t('Use the base prompt')}
    />
  )
}

export function PromptParts({ sections, onChange }: { sections: Sections; onChange: (sections: Record<string, string>) => void }) {
  const { t } = useI18n()
  const catalog = useResource(promptSections, 'prompt-sections')
  return (
    <Card title={t('Prompt for this role')} note={t('Each part starts from the base prompt. A part changed here applies to this role only.')}>
      {catalog.data && <RoleParts catalog={catalog.data} sections={sections} onChange={onChange} />}
      {catalog.phase === 'error' && <ErrorState onRetry={catalog.reload} />}
      {!catalog.data && catalog.phase !== 'error' && <Skeleton><TableSkeleton /></Skeleton>}
      <p className={adminStyles.note}>{t('The access rules do not depend on these instructions: the data stays limited to the role.')}</p>
    </Card>
  )
}
