import { Button } from '../../../components/Button/Button'
import { TextArea } from '../../../components/Form/TextArea'
import { Tag } from '../../../components/Tag/Tag'
import { useI18n } from '../../../i18n/useI18n'
import { approximateTokens } from '../../../lib/aiPolicy'
import type { PromptSectionMeta } from '../../../services/administration'
import adminStyles from '../Admin.module.css'
import styles from './Policy.module.css'

export const SECTION_LIMIT = 8000
const CATALOG = 'catalog'
const VARIABLES = ['{{role}}', '{{decisionStage}}', '{{actionTools}}', '{{maxTableRows}}', '{{chartTool}}', '{{reportTool}}']

const TITLES: Record<string, string> = {
  identity: 'Identity',
  rules: 'Rules',
  actions: 'Actions',
  investigation: 'How to investigate',
  catalog: 'View catalogue',
  formatting: 'Answer format',
  'follow-ups': 'Follow-up questions',
  example: 'Example',
}

const CONDITIONS: Record<string, string> = {
  always: 'Always',
  action_tools: 'With action tools',
  run_sql: 'With run_sql',
}

export interface PartState {
  text: string
  changed: boolean
  label: string
}

function PartItem({ section, state, onChange, onReset, resetLabel }: { section: PromptSectionMeta; state: PartState; onChange: (text: string) => void; onReset: () => void; resetLabel: string }) {
  const { t, fmt } = useI18n()
  const title = TITLES[section.key] ? t(TITLES[section.key]) : section.title
  return (
    <li>
      <details className={styles.part}>
        <summary className={styles.partSummary}>
          <span className={styles.partTitle}><span className={adminStyles.strong}>{title}</span> <code className={styles.code}>{section.key}</code></span>
          <Tag>{CONDITIONS[section.condition] ? t(CONDITIONS[section.condition]) : section.condition}</Tag>
          <Tag tone={state.changed ? 'warn' : 'neutral'}>{state.label}</Tag>
          <span className={styles.partTokens}>{t('about {0} tokens', fmt.integer(approximateTokens(state.text)))}</span>
        </summary>
        <div className={styles.partBody}>
          {section.key === CATALOG && <p className={adminStyles.note}>{t('The list of the views the role can read, with their columns, is added after this text for each question.')}</p>}
          <TextArea label={t('Text of the part {0}', title)} hiddenLabel rows={10} value={state.text} maxLength={SECTION_LIMIT} onChange={(event) => onChange(event.target.value)} />
          <div className={styles.partFoot}>
            <span className={styles.variables}>{t('Variables')}: {VARIABLES.map((name) => <code key={name} className={styles.variable}>{name}</code>)}</span>
            <span className={styles.partActions}>
              <span>{t('{0} / {1}', fmt.integer(state.text.length), fmt.integer(SECTION_LIMIT))}</span>
              {state.changed && <Button kind="out" size="sm" onClick={onReset}>{resetLabel}</Button>}
            </span>
          </div>
        </div>
      </details>
    </li>
  )
}

export function PartEditor({ sections, stateOf, onChange, onReset, resetLabel }: {
  sections: readonly PromptSectionMeta[]
  stateOf: (key: string) => PartState
  onChange: (key: string, text: string) => void
  onReset: (key: string) => void
  resetLabel: string
}) {
  const { t, fmt } = useI18n()
  const tokens = sections.reduce((total, section) => total + approximateTokens(stateOf(section.key).text), 0)
  return (
    <>
      <p className={adminStyles.note}>{t('{0} parts · about {1} tokens without the view list. Parts with a condition enter only when the role has it.', sections.length, fmt.integer(tokens))}</p>
      <ul className={styles.parts}>
        {sections.map((section) => (
          <PartItem key={section.key} section={section} state={stateOf(section.key)} onChange={(text) => onChange(section.key, text)} onReset={() => onReset(section.key)} resetLabel={resetLabel} />
        ))}
      </ul>
    </>
  )
}
