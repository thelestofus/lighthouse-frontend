import { useMemo } from 'react'
import { paths } from '../../app/paths'
import { AsyncContent } from '../../components/Async/AsyncContent'
import { ErrorState } from '../../components/Async/ErrorState'
import { Button, ButtonLink } from '../../components/Button/Button'
import { EmptyState } from '../../components/EmptyState/EmptyState'
import { PageHeader } from '../../components/Layout/PageHeader'
import { Page } from '../../components/Page/Page'
import { CataloguePageSkeleton } from '../../components/Skeleton/Composed'
import { Icon } from '../../components/Icon/Icon'
import { Tag } from '../../components/Tag/Tag'
import { useCatalogue } from '../../hooks/useCatalogue'
import { useCatalogueBrowser } from '../../hooks/useCatalogueBrowser'
import type { CatalogueBrowser } from '../../hooks/useCatalogueBrowser'
import { useI18n } from '../../i18n/useI18n'
import { providerLabel } from '../../services/types/employee-records'
import type { Catalogue as CatalogueData } from '../../services/types/employee-records'
import { CatalogueAsk } from './catalogue/CatalogueAsk'
import { CatalogueFilters, CatalogueTry } from './catalogue/CatalogueFilters'
import { CataloguePager } from './catalogue/CataloguePager'
import { CatalogueSearch } from './catalogue/CatalogueSearch'
import { CourseCard, CourseGrid } from './catalogue/CourseCard'
import styles from './Catalogue.module.css'

function useCountLabel(browser: CatalogueBrowser): string {
  const { t, fmt } = useI18n()
  const { total } = browser
  if (browser.smart) return total === 1 ? t('1 suggestion') : `${total} suggestions`
  if (browser.narrowed) return total === 1 ? t('1 course matches') : t('{0} courses match', total)
  return `${fmt.integer(total)} courses`
}

function NoMatch({ browser }: { browser: CatalogueBrowser }) {
  const { t } = useI18n()
  return (
    <EmptyState
      title={t('No course matches')}
      text={t('Try fewer words, another provider or another duration. If what you need is not in the catalogue, you can send a request.')}
      action={
        <div className={styles.emptyActions}>
          <Button kind="out" size="sm" onClick={browser.clearAll}>
            {t('Clear search and filters')}
          </Button>
          <ButtonLink to={paths.employee.requests} kind="ghost" size="sm">
            {t('Request a course')}
          </ButtonLink>
        </div>
      }
    />
  )
}

function AiNote({ tag, text }: { tag: string; text: string }) {
  return (
    <div className={styles.aiNote}>
      <Tag tone="ai">{tag}</Tag>
      <p>{text}</p>
    </div>
  )
}

function CatalogueResults({ browser }: { browser: CatalogueBrowser }) {
  const { t } = useI18n()
  const count = useCountLabel(browser)
  const whyById = useMemo(() => new Map(browser.whys.map((suggestion) => [suggestion.courseId, browser.aiEnabled ? suggestion.why : t(suggestion.why)])), [browser.whys, browser.aiEnabled, t])
  if (browser.aiPending && !browser.smart)
    return (
      <p role="status" className={styles.aiPending}>
        <Icon name="rocky" size={16} strokeWidth={1.5} />
        {t('Looking for courses that fit what you described…')}
      </p>
    )
  if (browser.total === 0)
    return (
      <>
        {browser.smart && browser.aiNote && <AiNote tag={t('AI')} text={browser.aiNote} />}
        <NoMatch browser={browser} />
      </>
    )
  return (
    <>
      {browser.smart && (
        <AiNote
          tag={t('Suggested by AI')}
          text={
            browser.aiNote ??
            t('No course in the catalogue is about cloud security exactly. These are the closest security courses, shortest first. Each one is a real catalogue entry, and its Why line says why it was picked.')
          }
        />
      )}
      <h2 className={styles.count}>{count}</h2>
      <CourseGrid>
        {browser.items.map(({ course }) => (
          <CourseCard key={course.id} course={course} why={browser.smart ? (whyById.get(course.id) ?? null) : null} />
        ))}
      </CourseGrid>
      <CataloguePager browser={browser} />
    </>
  )
}

const KNOWN_PROVIDERS = ['IFCAM', 'LinkedIn', 'Pluralsight']

function CatalogueSubtitle({ catalogue }: { catalogue: CatalogueData }) {
  const { t } = useI18n()
  const count = catalogue.courses.length
  const classic = catalogue.courses.every((course) => course.costEur === 0 && KNOWN_PROVIDERS.includes(course.provider))
  if (classic) return t('{0} courses from IFCAM, LinkedIn Learning and Pluralsight, all free.', count)
  return t('{0} courses from {1}.', count, catalogue.providers.map(providerLabel).join(', '))
}

function CatalogueContent({ catalogue }: { catalogue: CatalogueData }) {
  const { t } = useI18n()
  const browser = useCatalogueBrowser(catalogue)
  return (
    <>
      <PageHeader
        title={t('Catalogue')}
        subtitle={<CatalogueSubtitle catalogue={catalogue} />}
      />
      <div className={styles.body}>
        <div className={styles.controls}>
          <CatalogueAsk browser={browser} catalogue={catalogue} />
          <CatalogueSearch browser={browser} />
          {catalogue.exampleQuery && <CatalogueTry browser={browser} example={catalogue.exampleQuery} />}
          <CatalogueFilters browser={browser} catalogue={catalogue} />
        </div>
        <div className={styles.results}>
          <CatalogueResults browser={browser} />
        </div>
      </div>
    </>
  )
}

export default function Catalogue() {
  const { t } = useI18n()
  const catalogue = useCatalogue()
  return (
    <Page title={t('Lighthouse · Catalogue')} width="wide">
      <AsyncContent resource={catalogue} skeleton={<CataloguePageSkeleton />} error={(retry) => <ErrorState onRetry={retry} />}>
        {(data) => <CatalogueContent catalogue={data} />}
      </AsyncContent>
    </Page>
  )
}
