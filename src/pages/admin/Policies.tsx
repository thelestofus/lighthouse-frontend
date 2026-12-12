import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { Select } from '../../components/Form/Select'
import { TextArea } from '../../components/Form/TextArea'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { policyChanges, toggled } from '../../lib/aiPolicy'
import type { PolicyChange } from '../../lib/aiPolicy'
import { adminError, businessRoles, policyFor, publishPolicy } from '../../services/administration'
import type { PolicyEditor, RolePolicy } from '../../services/administration'
import { roleNote, Switch } from './AdminParts'
import { AdminView } from './AdminView'
import styles from './Admin.module.css'

const PROMPT_LIMIT = 4000

const SKILLS: Record<string, readonly [string, string]> = {
  REMINDER: ['Prepare team reminders', 'Proposes a reminder with the people and deadlines. It is sent only after the manager reviews it.'],
  ACCEPT_RECOMMENDATIONS: ['Accept recommendations', 'Prepares the acceptance of recommended courses. The person confirms before anything changes.'],
  CERTIFICATION_REVIEW: ['Review certifications', 'Checks a certificate against the catalogue and the validity rule.'],
  PAID_REQUEST_REVIEW: ['Review paid requests', 'Reviews a paid request, including courses the person already completed.'],
  REQUEST_DECISIONS: ['Prepare request decisions', 'Shows Approve and Reject on the requests waiting for this role.'],
}

const TOOLS: Record<string, string> = {
  list_views: 'Lists the analytics views with their columns',
  describe_view: 'Describes one analytics view: description and columns',
  run_sql: 'Runs one read-only SELECT over the analytics views',
  get_evidence: 'Fetches the rows of an analytics view by id',
}

const ACTIONS: Record<string, string> = {
  decide_request: 'Approves or rejects a request waiting for this role, when the person asks for it',
  decide_certification: 'Validates or rejects a certification, when the person asks for it',
  accept_recommendations: 'Accepts recommended courses, when the person asks for it',
  enrol_course: 'Enrols the person in a free catalogue course, when they ask for it',
  send_reminder: 'Sends a reminder to the team, when the manager asks for it',
}

const MODELS: Record<string, string> = {
  default: 'Deployment default · the model configured on the server',
  deterministic: 'Deterministic · fixed answers, sends no data to a model',
}

const CHANGES: Record<PolicyChange, string> = {
  enabled: 'assistant',
  model: 'model',
  skills: 'skills',
  tools: 'MCP tools',
  prompt: 'instructions',
}

function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={styles.card}>
      <div>
        <h3 id={id} className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardNote}>{note}</p>
      </div>
      {children}
    </section>
  )
}

function ToggleRow({ title, note, checked, onChange, code = false, tag }: { title: string; note: string; checked: boolean; onChange: (on: boolean) => void; code?: boolean; tag?: string }) {
  const id = useId()
  return (
    <div className={styles.toggleRow}>
      <div>
        <div className={styles.rowTitle}><span id={id} className={code ? styles.code : styles.strong}>{title}</span>{tag && <Tag tone="warn">{tag}</Tag>}</div>
        <div className={styles.muted}>{note}</div>
      </div>
      <Switch checked={checked} onChange={onChange} labelledBy={id} />
    </div>
  )
}

function PolicySections({ editor, draft, change }: { editor: PolicyEditor; draft: RolePolicy; change: (patch: Partial<RolePolicy>) => void }) {
  const { t } = useI18n()
  return (
    <>
      <Card title={t('Assistant')} note={t('Turns Ask Lighthouse on or off for this role.')}>
        <ToggleRow title={t('Ask Lighthouse')} note={t('When off, the assistant refuses the questions of this role.')}
          checked={draft.enabled} onChange={(enabled) => change({ enabled })} />
      </Card>
      <Card title={t('Model')} note={t('The available models come from the server configuration.')}>
        <Select label={t('Model')} value={draft.model} onChange={(model) => change({ model })} full
          options={editor.models.map((model) => ({ value: model, label: MODELS[model] ? t(MODELS[model]) : model }))} />
      </Card>
      <Card title={t('Skills that write')} note={t('The assistant prepares the change and the person confirms it. Lighthouse then writes it with the permissions of that person.')}>
        <div>
          {editor.skills.map((skill) => (
            <ToggleRow key={skill} title={t(SKILLS[skill]?.[0] ?? skill)} note={SKILLS[skill] ? t(SKILLS[skill][1]) : ''} tag={t('Writes after confirmation')}
              checked={draft.skills.includes(skill)} onChange={(on) => change({ skills: toggled(draft.skills, skill, on) })} />
          ))}
        </div>
      </Card>
      <Card title={t('Lighthouse Analytics · MCP tools')} note={t('Read only, within the scope of the role.')}>
        <div>
          {editor.tools.filter((tool) => !(tool in ACTIONS)).map((tool) => (
            <ToggleRow key={tool} code title={tool} note={TOOLS[tool] ? t(TOOLS[tool]) : ''}
              checked={draft.tools.includes(tool)} onChange={(on) => change({ tools: toggled(draft.tools, tool, on) })} />
          ))}
        </div>
        {!draft.tools.includes('run_sql') && (
          <div role="note" className={styles.warn}>
            <span className={styles.warnIcon}><Icon name="bang" /></span>
            <span>{t('Without run_sql the model cannot query data and only answers with what the other tools return.')}</span>
          </div>
        )}
      </Card>
      {editor.tools.some((tool) => tool in ACTIONS) && (
        <Card title={t('Lighthouse actions · MCP tools')} note={t('The assistant acts only when the person asks explicitly. Lighthouse runs the action with the permissions and rules of that person and records it in the audit log.')}>
          <div>
            {editor.tools.filter((tool) => tool in ACTIONS).map((tool) => (
              <ToggleRow key={tool} code title={tool} note={t(ACTIONS[tool] ?? '')} tag={t('Writes on request')}
                checked={draft.tools.includes(tool)} onChange={(on) => change({ tools: toggled(draft.tools, tool, on) })} />
            ))}
          </div>
        </Card>
      )}
      <Card title={t('Additional model instructions')} note={t('Text added to the model instructions for this role.')}>
        <TextArea label={t('Additional model instructions')} hiddenLabel rows={5} value={draft.prompt} maxLength={PROMPT_LIMIT}
          onChange={(event) => change({ prompt: event.target.value })} />
        <div className={styles.prompt}>
          <span>{t('It does not replace the access rules: the data stays limited to the role.')}</span>
          <span>{t('{0} / {1}', draft.prompt.length, PROMPT_LIMIT)}</span>
        </div>
      </Card>
    </>
  )
}

function History({ editor, onLoad }: { editor: PolicyEditor; onLoad: (policy: RolePolicy) => void }) {
  const { t, fmt } = useI18n()
  const id = useId()
  return (
    <aside aria-labelledby={id} className={styles.history}>
      <h3 id={id} className={styles.historyTitle}><Icon name="clock" />{t('Version history')}</h3>
      <ol className={styles.revisions}>
        {editor.revisions.map((revision, index) => (
          <li key={revision.revision} className={styles.revision}>
            <div>
              <div className={styles.strong}>{t('Version {0}', revision.revision)}{index === 0 && <span className={styles.muted}> · {t('in use')}</span>}</div>
              <div className={styles.muted}>{revision.publishedBy} · {fmt.date(revision.publishedAt)} {fmt.time(revision.publishedAt)}</div>
            </div>
            {index > 0 && <Button kind="out" size="sm" aria-label={t('Load version {0}', revision.revision)} onClick={() => onLoad(revision.policy)}>{t('Load')}</Button>}
          </li>
        ))}
      </ol>
      <p className={styles.note}>{t('Loading copies the version into the editor. Nothing changes until you publish.')}</p>
    </aside>
  )
}

function PolicyForm({ role, editor: initial, reload }: { role: string; editor: PolicyEditor; reload: () => void }) {
  const { t, fmt } = useI18n()
  const [editor, setEditor] = useState(initial)
  const latest = editor.revisions[0]
  const [draft, setDraft] = useState(latest.policy)
  const [busy, setBusy] = useState(false)
  const [published, setPublished] = useState(false)
  const [error, setError] = useState('')
  const changes = policyChanges(latest.policy, draft)
  function change(patch: Partial<RolePolicy>) {
    setDraft({ ...draft, ...patch })
    setPublished(false)
  }
  async function publish() {
    setBusy(true)
    setError('')
    try {
      const updated = await publishPolicy(role, latest.revision, draft)
      setEditor(updated)
      setDraft(updated.revisions[0].policy)
      setPublished(true)
    } catch (failure) {
      setError(adminError(failure))
    } finally {
      setBusy(false)
    }
  }
  const label = businessRoles.find((name) => name.toLowerCase() === role) ?? role
  return (
    <div className={styles.policyLayout}>
      <div className={styles.editor}>
        {changes.length > 0 && (
          <div role="region" aria-label={t('Unpublished changes')} className={styles.dirty}>
            <span className={styles.dirtyText}>
              <span className={styles.dirtyIcon}><Icon name="modified" /></span>
              <span><span className={styles.strong}>{t('Unpublished changes')}</span> · {changes.map((name) => t(CHANGES[name])).join(', ')}</span>
            </span>
            <span className={styles.actions}>
              <Button kind="out" onClick={() => setDraft(latest.policy)} disabled={busy}>{t('Discard')}</Button>
              <Button onClick={publish} busy={busy}>{t('Publish version {0}', latest.revision + 1)}</Button>
            </span>
          </div>
        )}
        {published && <OkMessage>{t('Version {0} published. It applies to the next questions of this role.', latest.revision)}</OkMessage>}
        {error && (
          <div className={styles.actions}>
            <p role="alert" className={styles.alert}>{t(error)}</p>
            <Button kind="out" size="sm" onClick={reload}>{t('Reload')}</Button>
          </div>
        )}
        <div className={styles.editorHead}>
          <div>
            <h2 className={styles.editorTitle}>{t(label)}</h2>
            <p className={styles.cardNote}>{t('Version {0} in use · published by {1} on {2}', latest.revision, latest.publishedBy, fmt.date(latest.publishedAt))}</p>
          </div>
          <StateBadge state={draft.enabled ? 'Active' : 'Inactive'} label={t(draft.enabled ? 'On' : 'Off')} />
        </div>
        <PolicySections editor={editor} draft={draft} change={change} />
      </div>
      <History editor={editor} onLoad={(policy) => change(policy)} />
    </div>
  )
}

function RoleNav({ role, onPick }: { role: string; onPick: (role: string) => void }) {
  const { t } = useI18n()
  return (
    <nav aria-label={t('Roles')} className={styles.roles}>
      <h2 className={styles.caps}>{t('Roles')}</h2>
      <ul className={styles.roleList}>
        {businessRoles.map((name) => (
          <li key={name}>
            <button type="button" className={styles.roleButton} aria-current={role === name.toLowerCase()} onClick={() => onPick(name.toLowerCase())}>
              <span className={styles.strong}>{t(name)}</span>
              <span className={styles.muted}>{t(roleNote(name))}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function RolePolicies() {
  const [role, setRole] = useState('employee')
  const [refresh, setRefresh] = useState(0)
  const resource = useResource(() => policyFor(role), `${role}:${refresh}`)
  return (
    <div className={styles.policyLayout}>
      <RoleNav role={role} onPick={setRole} />
      <div className={styles.editor}>
        {resource.data && <PolicyForm key={`${role}:${refresh}`} role={role} editor={resource.data} reload={() => setRefresh(refresh + 1)} />}
        {resource.phase === 'error' && <ErrorState onRetry={resource.reload} />}
        {!resource.data && resource.phase !== 'error' && <Skeleton><Stack gap={16}><PageHeaderSkeleton /></Stack></Skeleton>}
      </div>
    </div>
  )
}

export default function Policies() {
  return (
    <AdminView title="AI settings" subtitle="What the assistant can do for each role, with which model and which tools." width="wide">
      <RolePolicies />
    </AdminView>
  )
}
