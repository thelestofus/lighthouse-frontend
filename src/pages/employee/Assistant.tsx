import { useRef, useState } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AIAnswer } from '../../components/Assistant/AIAnswer'
import { Composer } from '../../components/Assistant/Composer'
import { Button, ButtonLink } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { Icon } from '../../components/Icon/Icon'
import { Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { dataSource } from '../../services/client'
import { LiveAssistantPage } from '../assistant/LiveAssistantPage'
import { PageHeaderSkeleton, TableSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { useAssistant } from '../../hooks/useAssistant'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import type { AssistantTopicKey, AssistantView, PlanItem } from '../../services/types/employee-learning'
import { AnswerBlock } from './assistant/AnswerBlocks'
import { PlanModal } from './assistant/PlanModal'
import { EvidenceBody } from './learning/EvidenceBody'
import { useRenderValue } from './learning/useRenderValue'
import styles from './assistant/Assistant.module.css'

function AssistantSkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <TableSkeleton />
      </Stack>
    </Skeleton>
  )
}

function planItems(view: AssistantView): PlanItem[] {
  const block = view.answers.why.blocks.find((candidate) => candidate.type === 'plan')
  return block?.type === 'plan' ? block.items : []
}

function PlanCard({ planned, count, onConfirm }: { planned: boolean; count: number; onConfirm: () => void }) {
  const { t } = useI18n()
  return (
    <div className={styles.planCard}>
      <span>
        <b className={styles.planTitle}>{t('Add the {0} trainings to your plan', count)}</b>
        <br />
        <span className={styles.planNote}>{planned ? t('Your compliance changes only when you complete them.') : t('Nothing happens until you confirm.')}</span>
      </span>
      {planned ? (
        <span className={styles.planned}>
          <OkLabel />
          <ButtonLink to={paths.employee.training()} kind="out">
            {t('Open My training')}
          </ButtonLink>
        </span>
      ) : (
        <Button aria-label={t('Confirm: add the {0} trainings to your plan', count)} onClick={onConfirm}>
          {t('Confirm')}
        </Button>
      )}
    </div>
  )
}

function OkLabel() {
  const { t } = useI18n()
  return (
    <span role="status" className={styles.okLabel}>
      <Icon name="check" />
      {t('Added to your plan')}
    </span>
  )
}

function Chips({ view, topic, onSelect }: { view: AssistantView; topic: AssistantTopicKey | null; onSelect: (key: AssistantTopicKey) => void }) {
  const { t } = useI18n()
  return (
    <div>
      <div className={styles.tryLabel}>{t('Try')}</div>
      <div role="group" aria-label={t('Suggested questions')} className={styles.chips}>
        {view.chips.map((chip) => (
          <Button key={chip.key} kind="pill" aria-pressed={chip.key === topic} className={cx(chip.key === topic && styles.chipOn)} onClick={() => onSelect(chip.key)}>
            {t(chip.label)}
          </Button>
        ))}
      </div>
    </div>
  )
}

function normalize(text: string): string {
  return text.trim().replace(/[?\s]+$/, '').toLowerCase()
}

type Exchange = { id: number; topic: AssistantTopicKey; typed: string | null }

function AssistantContent({ view, asked, onSelect }: { view: AssistantView; asked: readonly Exchange[]; onSelect: (key: AssistantTopicKey) => void }) {
  const { t, fmt } = useI18n()
  const [planned, setPlanned] = useState(view.initial.planned)
  const [planOpen, setPlanOpen] = useState(false)
  const [panelId, setPanelId] = useState<string | null>(view.initial.openPanel)
  const [shownId, setShownId] = useState<string | null>(null)
  if (panelId && panelId !== shownId) setShownId(panelId)
  const render = useRenderValue(setPanelId)
  const exchanges: Exchange[] = [{ id: 0, topic: view.initial.topic, typed: null }, ...asked]
  const last = exchanges[exchanges.length - 1] ?? exchanges[0]
  const evidence = view.evidence.find((item) => item.id === shownId)

  return (
    <>
      <PageHeader title={t('Ask about your training')} />
      <div className={styles.since}>
        <div className={styles.sinceTitle}>{t('Since your last visit on {0}', fmt.date(view.sinceLastVisit.date))}</div>
        <ul className={styles.sinceList}>
          {view.sinceLastVisit.items.map((item, index) => (
            <li key={index}>{render(item)}</li>
          ))}
        </ul>
      </div>
      <div className={styles.conversation}>
        {exchanges.map((exchange) => {
          const answer = view.answers[exchange.topic]
          return (
            <div key={exchange.id} className={styles.conversation}>
              <div className={styles.bubble}>{exchange.typed ?? t(answer.question)}</div>
              <AIAnswer paragraphs={[]} blocks={answer.blocks.map((block, index) => <AnswerBlock key={index} block={block} render={render} />)} trace={answer.trace.map((step) => t(step))} scope={render(answer.scope)} />
            </div>
          )
        })}
        {last.topic === 'why' && <PlanCard planned={planned} count={view.plan.courseIds.length} onConfirm={() => setPlanOpen(true)} />}
        <Chips view={view} topic={last.typed === null ? last.topic : null} onSelect={onSelect} />
      </div>
      <Drawer open={panelId !== null} onClose={() => setPanelId(null)} title={t('Where this comes from')}>
        {evidence && <EvidenceBody evidence={evidence} />}
      </Drawer>
      <PlanModal
        open={planOpen}
        plan={view.plan}
        items={planItems(view)}
        onOpenHours={() => setPanelId('hours')}
        onClose={() => setPlanOpen(false)}
        onConfirm={() => {
          setPlanned(true)
          setPlanOpen(false)
        }}
      />
    </>
  )
}

function FixtureAssistant() {
  const { t } = useI18n()
  const resource = useAssistant()
  const nextId = useRef(1)
  const [asked, setAsked] = useState<Exchange[]>([])

  const add = (topic: AssistantTopicKey, typed: string | null) => {
    const id = nextId.current++
    setAsked((current) => [...current, { id, topic, typed }])
  }
  const select = (key: AssistantTopicKey) => add(key, null)
  const ask = (text: string) => {
    const question = normalize(text)
    if (question === '' || !resource.data) return
    const chip = resource.data.chips.find((candidate) => normalize(candidate.label) === question || normalize(t(candidate.label)) === question)
    if (chip) {
      select(chip.key)
      return
    }
    add('na', text.trim())
  }

  return (
    <Page title={t('Lighthouse · Assistant')}>
      <AsyncContent resource={resource} skeleton={<AssistantSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(view) => <AssistantContent view={view} asked={asked} onSelect={select} />}
      </AsyncContent>
      <Composer placeholder={t('Ask anything about your training')} onSubmit={ask} />
    </Page>
  )
}

export default function Assistant() {
  const { t } = useI18n()
  if (dataSource() !== 'api') return <FixtureAssistant />
  return <LiveAssistantPage title={t('Ask about your training')} placeholder={t('Ask anything about your training')} suggestions={[t('Which of my trainings are overdue?'), t('What is due soon?')]} />
}
