import { useState } from 'react'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useResource } from '../../hooks/useResource'
import { useI18n } from '../../i18n/useI18n'
import { adminError, promptEditor, publishPrompt } from '../../services/administration'
import type { PromptEditor } from '../../services/administration'
import { Card } from './AdminParts'
import { AdminView } from './AdminView'
import { PartEditor } from './policy/PartEditor'
import { DirtyBar, VersionHistory } from './policy/VersionHistory'
import styles from './Admin.module.css'

function changedKeys(base: Readonly<Record<string, string>>, draft: Readonly<Record<string, string>>): string[] {
  return Object.keys(draft).filter((key) => draft[key] !== base[key])
}

function PromptForm({ editor: initial, reload }: { editor: PromptEditor; reload: () => void }) {
  const { t, fmt } = useI18n()
  const [editor, setEditor] = useState(initial)
  const latest = editor.revisions[0]
  const [draft, setDraft] = useState(latest.parts)
  const [busy, setBusy] = useState(false)
  const [published, setPublished] = useState(false)
  const [error, setError] = useState('')
  const changed = changedKeys(latest.parts, draft)
  const edit = (parts: Record<string, string>) => {
    setDraft(parts)
    setPublished(false)
  }
  async function publish() {
    setBusy(true)
    setError('')
    try {
      const updated = await publishPrompt(latest.revision, draft)
      setEditor(updated)
      setDraft(updated.revisions[0].parts)
      setPublished(true)
    } catch (failure) {
      setError(adminError(failure))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className={styles.policyLayout}>
      <div className={styles.editor}>
        {changed.length > 0 && <DirtyBar summary={changed.join(', ')} next={latest.revision + 1} busy={busy} onDiscard={() => setDraft(latest.parts)} onPublish={publish} />}
        {published && <OkMessage>{t('Version {0} of the base prompt published. It applies to the next questions of every role.', latest.revision)}</OkMessage>}
        {error && (
          <div className={styles.actions}>
            <p role="alert" className={styles.alert}>{t(error)}</p>
            <Button kind="out" size="sm" onClick={reload}>{t('Reload')}</Button>
          </div>
        )}
        <Card title={t('Base prompt')} note={t('Version {0} in use · published by {1} on {2}', latest.revision, latest.publishedBy, fmt.date(latest.publishedAt))}>
          <PartEditor
            sections={editor.sections}
            stateOf={(key) => {
              const isChanged = draft[key] !== latest.parts[key]
              return { text: draft[key] ?? '', changed: isChanged, label: isChanged ? t('Not published') : t('Published') }
            }}
            onChange={(key, text) => edit({ ...draft, [key]: text })}
            onReset={(key) => edit({ ...draft, [key]: latest.parts[key] ?? '' })}
            resetLabel={t('Undo the change')}
          />
          <p className={styles.note}>{t('A role can still change any part in AI settings. An empty part is left out of the prompt.')}</p>
        </Card>
      </div>
      <VersionHistory revisions={editor.revisions} onLoad={(index) => edit(editor.revisions[index].parts)} />
    </div>
  )
}

function BasePrompt() {
  const [refresh, setRefresh] = useState(0)
  const resource = useResource(promptEditor, `prompt:${refresh}`)
  return (
    <>
      {resource.data && <PromptForm key={refresh} editor={resource.data} reload={() => setRefresh(refresh + 1)} />}
      {resource.phase === 'error' && <ErrorState onRetry={resource.reload} />}
      {!resource.data && resource.phase !== 'error' && <Skeleton><Stack gap={16}><PageHeaderSkeleton /></Stack></Skeleton>}
    </>
  )
}

export default function Prompt() {
  return (
    <AdminView title="AI prompt" subtitle="The instructions the assistant receives for every question, in parts. Every published version is kept." width="wide">
      <BasePrompt />
    </AdminView>
  )
}
