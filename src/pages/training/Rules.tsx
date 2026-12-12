import { useState } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Icon } from '../../components/Icon/Icon'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton, SkeletonBox } from '../../components/Skeleton/Skeleton'
import { Stack } from '../../components/Layout/Blocks'
import { OkMessage } from '../../components/Toast/OkMessage'
import { useRules } from '../../hooks/useRules'
import { useRulesActions } from '../../hooks/useRulesActions'
import { useI18n } from '../../i18n/useI18n'
import type { RulesData } from '../../services/types/training-ops'
import { ChangePreview } from './rules/ChangePreview'
import { RestoreDialog, SaveDialog } from './rules/Dialogs'
import { Parameters } from './rules/Parameters'
import { ReferenceDate } from './rules/ReferenceDate'
import { defaultDraft, describeChanges, describeImpact, hasInvalidParam, initialDraft, parameterValues, savedDraft } from './rules/rulesForm'
import type { Draft } from './rules/rulesForm'
import styles from './rules/Rules.module.css'

type Dialog = 'save' | 'restore'
type Flash = 'saved' | 'restored'

function RulesSkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <SkeletonBox height={120} />
        <SkeletonBox height={240} />
      </Stack>
    </Skeleton>
  )
}

function ReferencePreview({ data, dateIndex, onOpenEvidence }: { data: RulesData; dateIndex: number; onOpenEvidence: () => void }) {
  const { t } = useI18n()
  const preview = data.previews[dateIndex]
  if (preview.comparedWith === null) {
    return <div className={styles.hint}>{t('This is the saved reference date. Move it to preview what changes. Nothing is saved until you choose Save.')}</div>
  }
  return <ChangePreview preview={preview} comparedOn={preview.comparedWith} onOpenEvidence={onOpenEvidence} />
}

function RulesContent({ data, onChanged }: { data: RulesData; onChanged: () => void }) {
  const i18n = useI18n()
  const { t, fmt } = i18n
  const [draft, setDraft] = useState<Draft>(() => initialDraft(data))
  const [saved, setSaved] = useState<Draft>(() => savedDraft(data))
  const [tried, setTried] = useState(false)
  const [dialog, setDialog] = useState<Dialog | null>(null)
  const [flash, setFlash] = useState<Flash | null>(null)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const actions = useRulesActions(onChanged)
  const defaults = defaultDraft(data)
  const preview = data.previews[draft.dateIndex]
  const lastIndex = data.referenceDates.length - 1

  const moveDate = (step: number) => setDraft({ ...draft, dateIndex: draft.dateIndex + step })
  const setParam = (index: number, value: string) => {
    setDraft({ ...draft, params: draft.params.map((current, position) => (position === index ? value : current)) })
    setTried(false)
  }
  const requestSave = () => (hasInvalidParam(draft) ? setTried(true) : setDialog('save'))
  const confirmSave = async () => {
    if (!(await actions.save(parameterValues(data, draft)))) return
    setSaved(draft)
    setDialog(null)
    setFlash('saved')
  }
  const confirmRestore = async () => {
    if (!(await actions.restore())) return
    setDraft(defaults)
    setSaved(defaults)
    setDialog(null)
    setFlash('restored')
    setTried(false)
  }

  return (
    <>
      <PageHeader
        title={t('Rules and parameters')}
        subtitle={t('Change a value and see who it affects before it takes effect.')}
        actions={
          <>
            <Button kind="out" onClick={() => setDialog('restore')}>
              {t('Restore defaults')}
            </Button>
            <Button onClick={requestSave}>{t('Save')}</Button>
          </>
        }
      />
      {actions.failed && (
        <div role="alert" className={styles.alert}>
          <Icon name="bang" />
          {t('Nothing was changed. Try again in a moment.')}
        </div>
      )}
      {flash === 'restored' && <OkMessage>{t('Defaults restored. The numbers match the baseline again.')}</OkMessage>}
      {flash === 'saved' && <OkMessage>{t('Saved. The new values apply to the next calculation.')}</OkMessage>}
      <section className={styles.dateSection}>
        <ReferenceDate
          date={data.referenceDates[draft.dateIndex]}
          canGoEarlier={draft.dateIndex > 0}
          canGoLater={draft.dateIndex < lastIndex}
          onEarlier={() => moveDate(-1)}
          onLater={() => moveDate(1)}
        />
        <ReferencePreview data={data} dateIndex={draft.dateIndex} onOpenEvidence={() => setEvidenceOpen(true)} />
      </section>
      <Parameters
        data={data}
        draft={draft}
        showError={tried && hasInvalidParam(draft)}
        onParam={setParam}
        onNotification={(notification) => setDraft({ ...draft, notification })}
      />
      <SaveDialog
        open={dialog === 'save'}
        lines={describeChanges(data, saved, draft, i18n)}
        busy={actions.busy}
        impact={draft.dateIndex === saved.dateIndex ? null : describeImpact(preview, i18n)}
        onClose={() => setDialog(null)}
        onConfirm={confirmSave}
      />
      <RestoreDialog busy={actions.busy} open={dialog === 'restore'} lines={describeChanges(data, draft, defaults, i18n)} onClose={() => setDialog(null)} onConfirm={confirmRestore} />
      <Drawer open={evidenceOpen} onClose={() => setEvidenceOpen(false)} title={t('Where this comes from')}>
        {preview.evidence && <EvidencePanel big={fmt.integer(preview.evidence.value)} how={t(preview.evidence.how)} source={preview.evidence.sources.map((source) => t(source))} />}
      </Drawer>
    </>
  )
}

export default function Rules() {
  const { t } = useI18n()
  const rules = useRules()
  return (
    <Page title={t('Lighthouse · Rules')}>
      <AsyncContent resource={rules} skeleton={<RulesSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <RulesContent data={data} onChanged={rules.reload} />}
      </AsyncContent>
    </Page>
  )
}
