import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { paths } from '../../app/paths'
import { Button } from '../../components/Button/Button'
import { Cover } from '../../components/Cover/Cover'
import { Facts, Grid, Muted, SideCard } from '../../components/Layout/Blocks'
import { Section } from '../../components/Layout/Section'
import { NumButton } from '../../components/NumButton/NumButton'
import { Progress } from '../../components/Progress/Progress'
import { Skeleton, SkeletonBar } from '../../components/Skeleton/Skeleton'
import { StateBadge, STATES } from '../../components/StateBadge/StateBadge'
import { Tag } from '../../components/Tag/Tag'
import { useGeneratedDescription } from '../../hooks/useGeneratedDescription'
import { useI18n } from '../../i18n/useI18n'
import { cx } from '../../lib/cx'
import { dataSource } from '../../services/client'
import { providerLabel } from '../../services/types/employee-records'
import type { CatalogueCourse, CourseFacts, CoursePersonalRecord } from '../../services/types/employee-records'
import styles from './CourseDetail.module.css'

export type CoursePanel = 'due' | 'progress'

export function CourseMeta({ course }: { course: CatalogueCourse }) {
  const { t, fmt } = useI18n()
  const duration = course.durationHours === null ? t('missing') : fmt.duration(course.durationHours)
  const cost = course.costEur === 0 ? t('Free') : `${fmt.integer(course.costEur)} EUR`
  return (
    <div className={styles.meta}>
      <span>{providerLabel(course.provider)}</span>
      <span aria-hidden="true">·</span>
      <span>{duration}</span>
      <span aria-hidden="true">·</span>
      <span>{cost}</span>
    </div>
  )
}

function Tile({ label, value, sub }: { label: string; value: ReactNode; sub: string }) {
  return (
    <div className={styles.tile}>
      <div className={styles.tileLabel}>{label}</div>
      <div className={styles.tileValue}>{value}</div>
      <div className={styles.tileSub}>{sub}</div>
    </div>
  )
}

export function AboutSection({ record, course }: { record: CoursePersonalRecord; course: CourseFacts }) {
  const { t } = useI18n()
  const label = t('Skills in the {0} file', providerLabel(course.provider))
  return (
    <Section title={t('About this course')}>
      <div className={styles.stackLeft}>
        <Tag tone="ai">{t('Generated, to review')}</Tag>
        <p className={styles.lead}>{t(record.description.text)}</p>
        <p className={styles.aboutNote}>{t('The catalogue has no description, so Lighthouse wrote this from the title. Training has not reviewed it yet.')}</p>
        <div className={styles.skills}>
          <span className={styles.skillsLabel}>{label}</span>
          {record.description.skills.map((skill) => (
            <Tag key={skill}>{t(skill)}</Tag>
          ))}
        </div>
      </div>
    </Section>
  )
}

function useCatalogueAbout(course: CourseFacts, catalogueDescription: string | null) {
  const { fmt } = useI18n()
  const generates = dataSource() === 'api' && catalogueDescription === null
  const facts = generates
    ? {
        title: course.title,
        provider: providerLabel(course.provider) || null,
        category: course.category || null,
        duration: course.durationHours === null ? null : fmt.duration(course.durationHours),
        pifor: null,
        sessions: [],
      }
    : null
  return useGeneratedDescription(facts)
}

export function CatalogueAboutSection({ course, catalogueDescription }: { course: CourseFacts; catalogueDescription: string | null }) {
  const { t } = useI18n()
  const generated = useCatalogueAbout(course, catalogueDescription)
  if (dataSource() !== 'api') return null
  if (catalogueDescription)
    return (
      <Section title={t('About this course')}>
        <p className={styles.lead}>{catalogueDescription}</p>
      </Section>
    )
  if (generated.loading)
    return (
      <Section title={t('About this course')}>
        <Skeleton>
          <div className={styles.stackLeft}>
            <SkeletonBar width={100} />
            <SkeletonBar width={80} />
          </div>
        </Skeleton>
      </Section>
    )
  if (!generated.text) return null
  return (
    <Section title={t('About this course')}>
      <div className={styles.stackLeft}>
        <Tag tone="ai">{t('Generated, to review')}</Tag>
        <p className={styles.lead}>{generated.text}</p>
        <p className={styles.aboutNote}>{t('The catalogue has no description, so Lighthouse wrote this from the title. Training has not reviewed it yet.')}</p>
      </div>
    </Section>
  )
}

function TimelineEntryRow({ entry, last, record }: { entry: CoursePersonalRecord['timeline'][number]; last: boolean; record: CoursePersonalRecord }) {
  const { t, fmt } = useI18n()
  const tone = STATES[entry.state][0]
  const text =
    entry.kind === 'Today'
      ? t('{0} days left, and nothing is recorded yet.', record.obligation.daysLeft)
      : entry.kind === 'Due date'
        ? t('Last day to complete it. It is still At Risk, not overdue.')
        : t('It becomes Non-Compliant. You get an in-app notification, and {0}, your manager, sees it as overdue.', record.manager)
  const date = fmt.date(entry.date)
  const when =
    entry.kind === 'Today' ? t('{0} · Today', date) : entry.kind === 'Due date' ? t('{0} · Due date', date) : t('{0} · Overdue if not completed', date)
  return (
    <li className={styles.timelineItem}>
      {!last && <span aria-hidden="true" className={styles.rail} />}
      <span aria-hidden="true" className={cx(styles.dot, styles[tone])} />
      <div className={styles.timelineBody}>
        <div className={styles.timelineText}>
          <div className={styles.timelineWhen}>{when}</div>
          <div className={styles.mutedText}>{text}</div>
        </div>
        <StateBadge state={entry.state} />
      </div>
    </li>
  )
}

export function ObligationSection({ record, open }: { record: CoursePersonalRecord; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { obligation } = record
  return (
    <Section title={t('Your obligation')}>
      <Grid min={260} gap={12}>
        <Tile
          label={t('Due date')}
          value={<NumButton onClick={() => open('due')}>{fmt.date(obligation.dueDate)}</NumButton>}
          sub={t('In {0} days', obligation.daysLeft)}
        />
        <Tile label={t('Deadline from')} value={t(obligation.deadlineFrom)} sub={t('Assignment {0}, assigned on {1}', obligation.assignmentId, fmt.date(obligation.assignedOn))} />
        <Tile
          label={t('Warning window')}
          value={t('{0} days', obligation.warningDays)}
          sub={t('At Risk since {0}. The duration is missing, so the short-course window applies.', fmt.date(obligation.atRiskFrom))}
        />
        <Tile label={t('Type')} value={t(obligation.type)} sub={t('It counts for your compliance.')} />
      </Grid>
      <div className={styles.next}>
        <h3 className={styles.nextTitle}>{t('What happens next')}</h3>
        <ol className={styles.timeline}>
          {record.timeline.map((entry, index) => (
            <TimelineEntryRow key={entry.kind} entry={entry} last={index === record.timeline.length - 1} record={record} />
          ))}
        </ol>
        <p className={styles.note}>{t('Your overall status is already Non-Compliant because {0} trainings are overdue.', record.overdueTrainings)}</p>
      </div>
    </Section>
  )
}

export function ProgressSection({ record, course, open }: { record: CoursePersonalRecord; course: CourseFacts; open: (panel: CoursePanel) => void }) {
  const { t, fmt } = useI18n()
  const { progress } = record
  const provider = providerLabel(course.provider)
  return (
    <Section title={t('Your progress')}>
      <div className={styles.progressBlock}>
        <Progress
          percent={progress.percent}
          width={320}
          label={
            <>
              <NumButton onClick={() => open('progress')}>{fmt.percent(progress.percent, 0)}</NumButton>
              {` · ${t(progress.state)}`}
            </>
          }
        />
        <p className={styles.progressText}>{t('Nothing is recorded for you on this course in the last {0} file, which covers {1} to {2}.', provider, fmt.date(progress.fileFrom), fmt.date(progress.fileTo))}</p>
        <div className={styles.callout}>
          <div className={styles.calloutTitle}>{t('Completed it elsewhere?')}</div>
          <div>{t('You cannot mark it here: completion comes from the provider file. It counts once Training imports a {0} file that shows it.', provider)}</div>
        </div>
      </div>
    </Section>
  )
}

export function FactsCard({ course }: { course: CourseFacts }) {
  const { t, fmt } = useI18n()
  const duration = course.durationHours === null ? <Muted size={16}>{t('missing')}</Muted> : fmt.duration(course.durationHours)
  const items = [
    { label: t('Provider'), value: providerLabel(course.provider) },
    { label: t('Category'), value: course.category },
    { label: t('Duration'), value: duration },
    { label: t('Cost'), value: `${fmt.integer(course.costEur)} EUR` },
    { label: t('Course ID'), value: course.id },
    ...(course.providerContentId ? [{ label: t('Provider content ID'), value: course.providerContentId }] : []),
    { label: t('In the catalogue'), value: <StateBadge state={course.status} /> },
  ]
  return (
    <SideCard title={t('Course facts')}>
      <Facts items={items} />
    </SideCard>
  )
}

export function AccessCard({ record, course }: { record: CoursePersonalRecord; course: CourseFacts }) {
  const { t, fmt } = useI18n()
  const provider = providerLabel(course.provider)
  return (
    <SideCard title={t('Your access')}>
      <div className={styles.access}>
        <span>{provider}</span>
        <StateBadge state={record.access.state} />
      </div>
      <Muted>{t('Lighthouse has no {0} licence record for you. Your only active platform is {1}, renewal {2}.', provider, record.access.activePlatform, fmt.date(record.access.renewalOn))}</Muted>
    </SideCard>
  )
}

export function SimilarCard({ course, enrolled, onEnrol }: { course: CatalogueCourse; enrolled: boolean; onEnrol: () => void }) {
  const { t } = useI18n()
  const { state } = useLocation()
  return (
    <div className={styles.simCard}>
      <Cover provider={course.provider} ratio="5 / 2" radius={0} />
      <div className={styles.simBody}>
        <h3 className={styles.simTitle}>
          <Link to={paths.employee.course(course.id)} state={state}>{course.title}</Link>
        </h3>
        <CourseMeta course={course} />
        <div className={styles.simAction}>
          {enrolled ? (
            <StateBadge state="Approved" label={t('Enrolled')} />
          ) : (
            <Button kind="out" size="sm" onClick={onEnrol} aria-label={t('Enrol in {0}', course.title)}>
              {t('Enrol')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
