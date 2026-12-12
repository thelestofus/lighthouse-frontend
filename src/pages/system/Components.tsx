import { useState } from 'react'
import type { ReactNode } from 'react'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button } from '../../components/Button/Button'
import { CellStrong, DataTable, useTableState } from '../../components/DataTable'
import type { Column } from '../../components/DataTable'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Attachment } from '../../components/Files/Attachment'
import { DocPreview } from '../../components/Files/DocPreview'
import { History } from '../../components/Flow/History'
import { Stepper } from '../../components/Flow/Stepper'
import { Select } from '../../components/Form/Select'
import { TextField } from '../../components/Form/TextField'
import { Icon } from '../../components/Icon/Icon'
import { Grid, Lines, Row, Rows } from '../../components/Layout/Blocks'
import { Modal } from '../../components/Modal/Modal'
import { NumButton } from '../../components/NumButton/NumButton'
import { BarePage } from '../../components/Page/Page'
import { Progress } from '../../components/Progress/Progress'
import { SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useComponentsShowcase } from '../../hooks/useComponentsShowcase'
import { useI18n } from '../../i18n/useI18n'
import type { ComponentsShowcase, ShowcasePerson, Swatch, SwatchTone, TypeStyle } from '../../services/components-showcase'
import styles from './Components.module.css'

type Dialog = 'preview' | 'confirm' | null

const SWATCH_CLASS: Record<SwatchTone, string> = {
  ink: styles.swatchInk,
  muted: styles.swatchMuted,
  teal: styles.swatchTeal,
  tealHover: styles.swatchTealHover,
  navBg: styles.swatchNavBg,
  border: styles.swatchBorder,
  line: styles.swatchLine,
  numUnderline: styles.swatchNumUnderline,
  red: styles.swatchRed,
  amber: styles.swatchAmber,
  blue: styles.swatchBlue,
}

const TYPE_CLASS: Record<TypeStyle, string> = {
  headline: styles.typeHeadline,
  subline: styles.typeSubline,
  section: styles.typeSection,
  body: styles.typeBody,
  small: styles.typeSmall,
}

function ShowcaseSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  )
}

function SwatchCard({ swatch }: { swatch: Swatch }) {
  const { t } = useI18n()
  return (
    <div className={styles.swatch}>
      <div className={`${styles.chip} ${SWATCH_CLASS[swatch.tone]}`} />
      <div>
        <b className={styles.strong}>{t(swatch.name)}</b>
        <div className={styles.small}>{t(swatch.label)}</div>
      </div>
    </div>
  )
}

function StateBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.box}>
      <div className={styles.small}>{title}</div>
      <div className={styles.boxBody}>{children}</div>
    </div>
  )
}

function PeopleTable({ people }: { people: ShowcasePerson[] }) {
  const { t, fmt } = useI18n()
  const columns: Column<ShowcasePerson>[] = [
    { id: 'name', label: t('Person'), width: 40, render: (row) => <CellStrong>{row.name}</CellStrong>, sortValue: (row) => row.name.toLowerCase() },
    { id: 'due', label: t('Oldest deadline'), width: 30, numeric: true, render: (row) => (row.oldestDeadline ? fmt.date(row.oldestDeadline) : ''), sortValue: (row) => row.oldestDeadline },
    { id: 'state', label: t('State'), width: 30, render: (row) => <StateBadge state={row.state} />, sortValue: (row) => row.state.toLowerCase() },
  ]
  const table = useTableState(people, {
    columns,
    searchKeys: ['name'],
    filters: [{ id: 'state', value: (row: ShowcasePerson) => row.state }],
    pageSize: 3,
  })
  const stateOptions = ['Non-Compliant', 'At Risk', 'Compliant', 'Unresolved'].map((value) => ({ value, label: t(value) }))
  return (
    <DataTable
      table={table}
      columns={columns}
      searchPlaceholder={t('Search people')}
      filters={[{ id: 'state', label: t('State'), allLabel: t('All state'), options: stateOptions }]}
    />
  )
}

function ShowcaseContent({ data, onEvidence, onDialog }: { data: ComponentsShowcase; onEvidence: () => void; onDialog: (dialog: Dialog) => void }) {
  const { t, fmt } = useI18n()
  const [provider, setProvider] = useState(data.providers[0]?.value ?? '')
  const { evidence } = data
  const rows = evidence.catalogueRows
  return (
    <>
      <div>
        <h1 className={styles.title}>{t('Lighthouse components and states')}</h1>
        <p className={styles.lead}>{t('One look for every screen: white page, one teal action, state as icon and word, every number explains itself.')}</p>
      </div>
      <ShowcaseSection title={t('Colours')}>
        <Grid min={150} gap={16}>
          {data.colours.map((swatch) => (
            <SwatchCard key={swatch.name} swatch={swatch} />
          ))}
        </Grid>
      </ShowcaseSection>
      <ShowcaseSection title={t('State colours')}>
        <Grid min={200} gap={16}>
          {data.stateColours.map((swatch) => (
            <SwatchCard key={swatch.name} swatch={swatch} />
          ))}
        </Grid>
      </ShowcaseSection>
      <ShowcaseSection title={t('State labels, always icon and word')}>
        <Grid min={220} gap={20}>
          {data.stateGroups.map((group) => (
            <div key={group.title} className={styles.stateGroup}>
              <div className={styles.small}>{t(group.title)}</div>
              {group.states.map((state) => (
                <div key={state}>
                  <StateBadge state={state} />
                </div>
              ))}
            </div>
          ))}
        </Grid>
      </ShowcaseSection>
      <ShowcaseSection title={t('Type')}>
        {data.typeScale.map((item) => (
          <div key={item.label} className={styles.typeRow}>
            <span className={styles.typeLabel}>{t(item.label)}</span>
            <span className={TYPE_CLASS[item.style]}>{t(item.sample)}</span>
          </div>
        ))}
      </ShowcaseSection>
      <ShowcaseSection title={t('Actions and evidence')}>
        <div className={styles.actions}>
          <Button>{t('Primary, one per screen')}</Button>
          <Button kind="out">{t('Secondary')}</Button>
          <Button kind="pill">{t('Suggested question')}</Button>
          <span className={styles.evidenceValue}>
            {`${t('Evidence value:')} `}
            <NumButton onClick={onEvidence}>{fmt.duration(evidence.rows.reduce((sum, row) => sum + row.hours, 0))}</NumButton>
          </span>
        </div>
        <div className={styles.evidenceBox}>
          <EvidencePanel
            big={fmt.duration(evidence.rows.reduce((sum, row) => sum + row.hours, 0))}
            how={t('Sum of the catalogue duration of the three courses.')}
            extra={<Lines items={evidence.rows.map((row) => ({ label: row.title, value: fmt.duration(row.hours) }))} />}
            source={[t('{0}, rows {1}, {2} and {3}', evidence.catalogueFile, rows[0] ?? '', rows[1] ?? '', rows[2] ?? ''), t('Reference date {0}', fmt.date(evidence.referenceDate))]}
          />
        </div>
      </ShowcaseSection>
      <ShowcaseSection title={t('Approval steps')}>
        <Stepper items={data.steps.map((step) => ({ ...step, name: t(step.name), who: t(step.who) }))} />
      </ShowcaseSection>
      <ShowcaseSection title={t('Learning path progress, example')}>
        <div className={styles.pathCard}>
          <div>
            <b className={styles.strong}>{data.path.title}</b>
            <div className={styles.pathProgress}>
              <Progress percent={data.path.percent} label={t(data.path.label)} width={160} />
            </div>
          </div>
          <Rows>
            {data.path.modules.map((module, index) => (
              <Row key={module.title}>
                <span>{`${index + 1}. ${module.title}`}</span>
                <StateBadge state={module.done ? 'Completed' : 'Not Started'} />
              </Row>
            ))}
          </Rows>
        </div>
      </ShowcaseSection>
      <ShowcaseSection title={t('Every data view in each state')}>
        <Grid min={300} gap={20}>
          <StateBox title={t('Loading')}>
            <div role="status" aria-label={t('Loading')} className={styles.loading}>
              <SkeletonBar width={70} />
              <SkeletonBar width={90} />
              <SkeletonBar width={55} />
              <SkeletonBar width={80} />
            </div>
          </StateBox>
          <StateBox title={t('Empty')}>
            <div className={styles.center}>
              <div className={styles.strong}>{t('No requests yet')}</div>
              <div className={styles.muted}>{t('Requests you send show here with each approval step.')}</div>
            </div>
          </StateBox>
          <StateBox title={t('Error')}>
            <ErrorState onRetry={() => undefined} />
          </StateBox>
          <StateBox title={t('No denominator')}>
            <div>
              <div className={styles.bigValue}>N/A</div>
              <div className={styles.muted}>{t('Unknown business unit · 0 of 0 employees. Never shown as 0%.')}</div>
            </div>
          </StateBox>
          <StateBox title={t('Missing value')}>
            <div>
              <div className={`${styles.bigValue} ${styles.muted}`}>{t('missing')}</div>
              <div className={styles.muted}>{t('Duration not in the catalogue. Never shown as 0.')}</div>
            </div>
          </StateBox>
          <StateBox title={t('Outside your access')}>
            <div className={styles.denied}>
              <Icon name="lock" size={20} strokeWidth={1.5} tone="muted" />
              <div>
                <div className={styles.strong}>{t('This person is not in your team')}</div>
                <div className={styles.muted}>{t('You can see your 56 direct reports.')}</div>
              </div>
            </div>
          </StateBox>
        </Grid>
      </ShowcaseSection>
      <ShowcaseSection title={t('Table: search with autocomplete, filters, sorting, pagination')}>
        <PeopleTable people={data.people} />
      </ShowcaseSection>
      <ShowcaseSection title={t('Form fields')}>
        <Grid min={240} gap={16}>
          <TextField label={t('Course title')} placeholder={t('Course title')} note={t('Shown to employees')} />
          <Select label={t('Provider')} hideLabel={false} full options={data.providers} value={provider} onChange={setProvider} />
          <TextField label={t('URL')} placeholder={t('https://')} error={t('An active course needs a provider and a URL.')} />
        </Grid>
      </ShowcaseSection>
      <ShowcaseSection title={t('Files and preview')}>
        <Attachment name={data.attachment.name} meta={t(data.attachment.meta)} onView={() => onDialog('preview')} onDownload={() => onDialog('preview')} />
      </ShowcaseSection>
      <ShowcaseSection title={t('Timeline')}>
        <History items={data.history.map((item) => ({ ...item, when: fmt.date(item.when), what: t(item.what) }))} />
      </ShowcaseSection>
      <ShowcaseSection title={t('Dialogs')}>
        <div>
          <Button kind="out" onClick={() => onDialog('confirm')}>
            {t('Open a confirmation dialog')}
          </Button>
        </div>
      </ShowcaseSection>
    </>
  )
}

export default function Components() {
  const { t, fmt } = useI18n()
  const showcase = useComponentsShowcase()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const close = () => setDialog(null)
  const data = showcase.data

  return (
    <BarePage title={t('Lighthouse · Components and states')}>
      <AsyncContent resource={showcase} skeleton={<div />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(loaded) => <ShowcaseContent data={loaded} onEvidence={() => setEvidenceOpen(true)} onDialog={setDialog} />}
      </AsyncContent>
      {data && (
        <>
          <Modal open={dialog === 'preview'} onClose={close} title={data.attachment.name} width={640} footer={<Button onClick={close}>{t('Close')}</Button>}>
            <DocPreview
              kind={t(data.certificate.kind)}
              title={data.certificate.title}
              person={data.certificate.person}
              lines={[
                [t('Issuer'), data.certificate.issuer],
                [t('Obtained'), fmt.date(data.certificate.obtained)],
                [t('Expires'), fmt.date(data.certificate.expires)],
              ]}
            />
          </Modal>
          <Modal
            open={dialog === 'confirm'}
            onClose={close}
            title={t('Deactivate this course?')}
            footer={
              <>
                <Button kind="out" onClick={close}>
                  {t('Cancel')}
                </Button>
                <Button onClick={close}>{t('Deactivate')}</Button>
              </>
            }
          >
            <p className={styles.plain}>{t('Existing obligations stay in force and can still be completed. Nobody can enrol again.')}</p>
          </Modal>
          <Drawer open={evidenceOpen} onClose={() => setEvidenceOpen(false)} title={t('Where this comes from')}>
            <EvidencePanel
              big={fmt.duration(data.evidence.rows.reduce((sum, row) => sum + row.hours, 0))}
              how={t('Sum of the catalogue duration of the three courses.')}
              extra={<Lines items={data.evidence.rows.map((row) => ({ label: row.title, value: fmt.duration(row.hours) }))} />}
              source={[t('Reference date {0}', fmt.date(data.evidence.referenceDate))]}
            />
          </Drawer>
        </>
      )}
    </BarePage>
  )
}
