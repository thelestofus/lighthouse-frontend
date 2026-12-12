import { useState } from 'react'
import { useNavigate } from 'react-router'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { AIAnswer } from '../../components/Assistant/AIAnswer'
import { Composer } from '../../components/Assistant/Composer'
import { ButtonLink } from '../../components/Button/Button'
import { Drawer } from '../../components/Drawer/Drawer'
import { EvidencePanel } from '../../components/Evidence/EvidencePanel'
import { Grid, Lines, Stack } from '../../components/Layout/Blocks'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Subheading } from '../../components/Layout/Section'
import { NumButton } from '../../components/NumButton/NumButton'
import { Page } from '../../components/Page/Page'
import { CardGridSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useEmployeeHome } from '../../hooks/useEmployeeHome'
import { useHomeExplanation } from '../../hooks/useHomeExplanation'
import { useReturnState } from '../../hooks/useReturnState'
import { useI18n } from '../../i18n/useI18n'
import { nextCards, startCards, startHours } from '../../services/home'
import type { EmployeeHome, HomeCard } from '../../services/home'
import styles from './Home.module.css'

type Panel = 'why' | 'hours' | 'date'

function CourseCard({ card }: { card: HomeCard }) {
  const { t, fmt } = useI18n()
  const back = useReturnState()
  const meta = [card.durationHours === null ? null : fmt.duration(card.durationHours), card.due ? t(card.overdue ? 'Was due {0}' : 'Due {0}', fmt.date(card.due)) : null]
    .filter((part) => part !== null)
    .join(' · ')
  return (
    <div className={styles.startCard}>
      <div>
        {card.state && (
          <div className={styles.startState}>
            <StateBadge state={card.state} />
          </div>
        )}
        <div className={styles.startTitle}>{card.title}</div>
        {meta && <div className={styles.startMeta}>{meta}</div>}
      </div>
      <ButtonLink to={paths.employee.course(card.courseId)} state={back} kind="main" full ariaLabel={t(card.progress > 0 ? 'Continue {0}' : 'Start {0}', card.title)}>
        {t(card.progress > 0 ? 'Continue' : 'Start')}
      </ButtonLink>
    </div>
  )
}

function HomeSkeleton() {
  return (
    <Skeleton>
      <Stack gap={24}>
        <PageHeaderSkeleton />
        <CardGridSkeleton />
      </Stack>
    </Skeleton>
  )
}

function HomeContent({ home, open }: { home: EmployeeHome; open: (panel: Panel) => void }) {
  const { t, tr, fmt } = useI18n()
  const later = nextCards(home)
  return (
    <>
      <Stack gap={24}>
        <PageHeader
          status={home.status}
          title={t('You have {0} overdue trainings', home.overdueCount)}
          subtitle={tr('Start with these three. They take {0} in total.', <NumButton onClick={() => open('hours')}>{fmt.duration(startHours(home))}</NumButton>)}
        />
        <Grid min={260}>
          {startCards(home).map((card) => (
            <CourseCard key={card.courseId} card={card} />
          ))}
        </Grid>
      </Stack>
      {later.length > 0 && (
        <section>
          <Subheading title={t('Then')} />
          <Grid min={260}>
            {later.map((card) => (
              <CourseCard key={card.courseId} card={card} />
            ))}
          </Grid>
        </section>
      )}
    </>
  )
}

function HomePanels({ home, panel, open, close }: { home: EmployeeHome; panel: Panel | null; open: (panel: Panel) => void; close: () => void }) {
  const { t, tr, fmt } = useI18n()
  const reference = fmt.date(home.referenceDate)
  const { deadline } = home
  const title = panel === 'why' ? t('Why is one deadline from 2024?') : t('Where this comes from')
  const rows = home.start.map((course) => course.catalogueRow)
  const { explanation, active } = useHomeExplanation(home, panel === 'why')
  const written = active && explanation.phase === 'ready' ? (explanation.data?.paragraphs ?? null) : null
  const writing = active && (explanation.phase === 'waiting' || explanation.phase === 'skeleton')
  const standard = [
    tr(
      'You joined on {0}. These courses were due {2} days later, on {1}.',
      <NumButton onClick={() => open('date')}>{fmt.date(deadline.entryDate)}</NumButton>,
      <NumButton onClick={() => open('date')}>{fmt.date(deadline.due)}</NumButton>,
      deadline.initialDays,
    ),
    t('Finish the three short ones and only one overdue training is left.'),
  ]
  return (
    <Drawer open={panel !== null} onClose={close} title={title}>
      {panel === 'why' && (
        <>
          <AIAnswer
            paragraphs={writing ? [] : (written ?? standard)}
            body={
              writing ? (
                <Skeleton>
                  <SkeletonBar width={90} />
                  <SkeletonBar width={70} />
                </Skeleton>
              ) : undefined
            }
            trace={[t('HR file: your entry date'), t('PIFOR mapping: initial deadline in days'), t('Your obligations on the reference date')]}
            scope={t('Answering as Employee, with your data only. Reference date {0}.', reference)}
          />
          <div>
            <ButtonLink to={paths.employee.assistant} kind="out">
              {t('Continue in Assistant')}
            </ButtonLink>
          </div>
        </>
      )}
      {panel === 'hours' && (
        <EvidencePanel
          big={fmt.duration(startHours(home))}
          how={t('Sum of the catalogue duration of the three courses.')}
          extra={<Lines items={home.start.map((course) => ({ label: course.title, value: fmt.duration(course.durationHours) }))} />}
          source={[t('{0}, rows {1}, {2} and {3}', home.catalogueFile, rows[0] ?? '', rows[1] ?? '', rows[2] ?? ''), t('Reference date {0}', reference)]}
        />
      )}
      {panel === 'date' && (
        <EvidencePanel
          big={fmt.date(deadline.due)}
          how={t('Entry date {0} + {1} days. No IFCAM registration end exists for these courses.', fmt.date(deadline.entryDate), deadline.initialDays)}
          source={[t('HR file, row {0}', deadline.hrRow), t('{0}, initial deadline {1} days', deadline.mappingFile, deadline.initialDays), t('Reference date {0}', reference)]}
        />
      )}
    </Drawer>
  )
}

export default function Home() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const home = useEmployeeHome()
  const [panel, setPanel] = useState<Panel | null>(null)

  return (
    <Page title={t('Lighthouse · Home')}>
      <AsyncContent resource={home} skeleton={<HomeSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <HomeContent home={data} open={setPanel} />}
      </AsyncContent>
      <Composer
        placeholder={t('Ask anything about your training')}
        chips={[{ label: t('Why is one deadline from 2024?'), onSelect: () => setPanel('why') }]}
        onSubmit={(question) => navigate(paths.employee.assistant, { state: { question } })}
      />
      {home.data && <HomePanels home={home.data} panel={panel} open={setPanel} close={() => setPanel(null)} />}
    </Page>
  )
}
