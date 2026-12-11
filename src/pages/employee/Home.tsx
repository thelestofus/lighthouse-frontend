import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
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
import { Progress } from '../../components/Progress/Progress'
import { CardGridSkeleton, PageHeaderSkeleton } from '../../components/Skeleton/Composed'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { StateBadge } from '../../components/StateBadge/StateBadge'
import { useEmployeeHome } from '../../hooks/useEmployeeHome'
import { useI18n } from '../../i18n/useI18n'
import { startHours } from '../../services/home'
import type { EmployeeHome, NextCourse, StartCourse } from '../../services/home'
import styles from './Home.module.css'

type Panel = 'why' | 'hours' | 'date'

function StartCard({ course, primary }: { course: StartCourse; primary: boolean }) {
  const { t, fmt } = useI18n()
  return (
    <div className={styles.startCard}>
      <div>
        <div className={styles.startTitle}>{course.title}</div>
        <div className={styles.startMeta}>{fmt.duration(course.durationHours)}</div>
      </div>
      <ButtonLink to={paths.employee.course(course.courseId)} kind={primary ? 'main' : 'out'} full ariaLabel={t('Start {0}', course.title)}>
        {t('Start')}
      </ButtonLink>
    </div>
  )
}

function NextRow({ course }: { course: NextCourse }) {
  const { t, fmt } = useI18n()
  return (
    <li className={styles.nextRow}>
      <div className={styles.nextMain}>
        <Link to={paths.employee.course(course.courseId)} className={styles.nextLink}>
          {course.title}
        </Link>
        <div className={styles.nextProgress}>
          <Progress percent={course.progress} label={`${fmt.percent(course.progress, 0)} · ${t(course.trainingStatus)}`} />
        </div>
      </div>
      <span className={styles.nextDue}>{course.overdue ? t('Was due {0}', fmt.date(course.due)) : t('Due {0}', fmt.date(course.due))}</span>
      <span className={styles.nextState}>
        <StateBadge state={course.state} />
      </span>
    </li>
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
  return (
    <>
      <Stack gap={24}>
        <PageHeader
          status={home.status}
          title={t('You have {0} overdue trainings', home.overdueCount)}
          subtitle={tr('Start with these three. They take {0} in total.', <NumButton onClick={() => open('hours')}>{fmt.duration(startHours(home))}</NumButton>)}
        />
        <Grid>
          {home.start.map((course, index) => (
            <StartCard key={course.courseId} course={course} primary={index === 0} />
          ))}
        </Grid>
      </Stack>
      <section>
        <Subheading title={t('Then')} />
        <ul className={styles.nextList}>
          {home.next.map((course) => (
            <NextRow key={course.courseId} course={course} />
          ))}
        </ul>
      </section>
    </>
  )
}

function HomePanels({ home, panel, open, close }: { home: EmployeeHome; panel: Panel | null; open: (panel: Panel) => void; close: () => void }) {
  const { t, tr, fmt } = useI18n()
  const reference = fmt.date(home.referenceDate)
  const { deadline } = home
  const title = panel === 'why' ? t('Why is one deadline from 2024?') : t('Where this comes from')
  const rows = home.start.map((course) => course.catalogueRow)
  return (
    <Drawer open={panel !== null} onClose={close} title={title}>
      {panel === 'why' && (
        <>
          <AIAnswer
            paragraphs={[
              tr(
                'You joined on {0}. These courses were due {2} days later, on {1}.',
                <NumButton onClick={() => open('date')}>{fmt.date(deadline.entryDate)}</NumButton>,
                <NumButton onClick={() => open('date')}>{fmt.date(deadline.due)}</NumButton>,
                deadline.initialDays,
              ),
              t('Finish the three short ones and only one overdue training is left.'),
            ]}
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
          big={fmt.hours(startHours(home))}
          how={t('Sum of the catalogue duration of the three courses.')}
          extra={<Lines items={home.start.map((course) => ({ label: course.title, value: fmt.number(course.durationHours, 4) }))} />}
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
        onSubmit={() => navigate(paths.employee.assistant)}
      />
      {home.data && <HomePanels home={home.data} panel={panel} open={setPanel} close={() => setPanel(null)} />}
    </Page>
  )
}
