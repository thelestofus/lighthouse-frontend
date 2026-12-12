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
import { useSelectedScenario } from '../../hooks/useSelectedScenario'
import { useI18n } from '../../i18n/useI18n'
import type { RulePreview, RulesData } from '../../services/types/training-ops'
import { ChangePreview } from './rules/ChangePreview'
import { RestoreDialog, SaveDialog } from './rules/Dialogs'
import { FrequencySection } from './rules/FrequencySection'
import { Parameters } from './rules/Parameters'
import { ReferenceDate } from './rules/ReferenceDate'
import { ScenarioPicker } from './rules/ScenarioPicker'
import { defaultDraft, describeChanges, describeFrequency, describeImpact, hasInvalidParam, initialDraft, previewIndex, savedDraft, submissionOf } from './rules/rulesForm'
import type { Draft } from './rules/rulesForm'
import { useFrequencyForm } from './rules/useFrequencyForm'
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

function ReferencePreview({ data, preview, onOpenEvidence }: { data: RulesData; preview: RulePreview | null; onOpenEvidence: () => void }) {
  const { t } = useI18n()
  if (preview === null || data.referenceDates.length === 1) return null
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
  const frequency = useFrequencyForm(data, actions)
  const { select } = useSelectedScenario()
  const defaults = defaultDraft(data)
  const dateIndex = previewIndex(data, draft.referenceDate)
  const preview = dateIndex === -1 ? null : data.previews[dateIndex]
  const lastIndex = data.referenceDates.length - 1
  const { editable } = data.scenario

  const setDate = (referenceDate: string) => referenceDate !== '' && setDraft({ ...draft, referenceDate })
  const moveDate = (step: number) => setDate(data.referenceDates[dateIndex + step])
  const setParam = (index: number, value: string) => {
    setDraft({ ...draft, params: draft.params.map((current, position) => (position === index ? value : current)) })
    setTried(false)
  }
  const requestSave = () => (hasInvalidParam(draft) ? setTried(true) : setDialog('save'))
  const confirmSave = async () => {
    if (!(await actions.save(submissionOf(data, draft)))) return
    setSaved(draft)
    setDialog(null)
    setFlash('saved')
  }
  const confirmRestore = async () => {
    if (!(await actions.restore(data.scenario.id))) return
    setDraft(defaults)
    setSaved(defaults)
    frequency.adopt(data.defaults.notification)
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
            <Button kind="out" disabled={actions.busy} onClick={() => setDialog('restore')}>
              {t('Restore defaults')}
            </Button>
            <Button disabled={!editable || actions.busy} onClick={requestSave}>
              {t('Save')}
            </Button>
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
      {data.scenarios !== null && (
        <ScenarioPicker scenario={data.scenario} scenarios={data.scenarios} busy={actions.busy} onSelect={select} onCreate={actions.createCopy} />
      )}
      <section className={styles.dateSection}>
        <ReferenceDate
          date={draft.referenceDate}
          disabled={!editable}
          stepping={data.referenceDates.length > 1}
          canGoEarlier={dateIndex > 0}
          canGoLater={dateIndex !== -1 && dateIndex < lastIndex}
          onDate={setDate}
          onEarlier={() => moveDate(-1)}
          onLater={() => moveDate(1)}
        />
        <ReferencePreview data={data} preview={preview} onOpenEvidence={() => setEvidenceOpen(true)} />
      </section>
      <Parameters
        data={data}
        draft={draft}
        showError={tried && hasInvalidParam(draft)}
        disabled={!editable}
        onParam={setParam}
      />
      <FrequencySection data={data} form={frequency} busy={actions.busy} />
      <SaveDialog
        open={dialog === 'save'}
        lines={describeChanges(data, saved, draft, i18n)}
        busy={actions.busy}
        impact={preview === null || draft.referenceDate === saved.referenceDate ? null : describeImpact(preview, i18n)}
        onClose={() => setDialog(null)}
        onConfirm={confirmSave}
      />
      <RestoreDialog busy={actions.busy} open={dialog === 'restore'} lines={[...describeChanges(data, draft, defaults, i18n), ...describeFrequency(data.notification.label, frequency.saved, data.defaults.notification, i18n)]} onClose={() => setDialog(null)} onConfirm={confirmRestore} />
      <Drawer open={evidenceOpen} onClose={() => setEvidenceOpen(false)} title={t('Where this comes from')}>
        {preview?.evidence && <EvidencePanel big={fmt.integer(preview.evidence.value)} how={t(preview.evidence.how)} source={preview.evidence.sources.map((source) => t(source))} />}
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
        {(data) => <RulesContent key={data.scenario.id ?? 'baseline'} data={data} onChanged={rules.reload} />}
      </AsyncContent>
    </Page>
  )
}
